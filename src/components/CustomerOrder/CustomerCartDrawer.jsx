import React, { useState } from 'react';
import { useCustomerCart } from './CustomerCartContext';
import { placeOrder } from '../../api';
import DrinkIcon from '../Kiosk/DrinkIcon';

// Convert common US phone number formats into E.164 format.
// ex: (979) 555-1234 becomes +19795551234.
function normalizePhoneNumber(phone) {
  const trimmed = phone.trim();

  if (!trimmed) return '';

  // Already includes an international country code.
  if (trimmed.startsWith('+')) {
    return trimmed.replace(/[^\d+]/g, '');
  }

  const digits = trimmed.replace(/\D/g, '');

  // Accept a 10-digit US number or an 11-digit number beginning with 1.
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;

  return '';
}

async function customerRequest(endpoint, body) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify(body)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Unable to process customer information.');
  }

  return data;
}

export default function CustomerCartDrawer({
  isOpen,
  onClose,
  onEditItem,
  onOrderSuccess,
  isMobile,
  isSimulated
}) {
  const {
    items,
    removeItem,
    clearCart,
    subtotal,
    tax,
    total,
    profile,
    updateProfile,
    addRecentOrder
  } = useCustomerCart();

  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Checkout customer information
  const [checkoutType, setCheckoutType] = useState('guest');
  const [customerName, setCustomerName] = useState(profile.name || '');
  const [customerPhone, setCustomerPhone] = useState(profile.phone || '');

  // Account lookup information
  const [customerId, setCustomerId] = useState(null);
  const [accountStatus, setAccountStatus] = useState('idle');
  const [accountMessage, setAccountMessage] = useState('');

  // SMS consent is independent of entering a phone number.
  const [smsConsent, setSmsConsent] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('apple-pay');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  if (!isOpen) return null;

  // Calculate estimated pickup time (~15 mins from now).
  const estimatedTime = (() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 15);

    let hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12 || 12;

    return `${hours}:${minutes} ${ampm}`;
  })();

  function handleCheckoutTypeChange(type) {
    setCheckoutType(type);
    setCheckoutError('');
    setAccountMessage('');
    setAccountStatus('idle');
    setCustomerId(null);

    // Keep the customer's saved name when switching to guest checkout,
    // but don't require an account for a guest order.
  }

  function handlePhoneChange(value) {
    setCustomerPhone(value);

    // A changed phone number invalidates any previous lookup.
    setCustomerId(null);
    setAccountStatus('idle');
    setAccountMessage('');
    setCheckoutError('');
  }

  async function handleAccountLookup() {
    const normalizedPhone = normalizePhoneNumber(customerPhone);

    if (!normalizedPhone) {
      setCheckoutError(
        'Enter a valid US phone number, such as (979) 555-1234.'
      );
      return;
    }

    setIsLookingUp(true);
    setCheckoutError('');
    setAccountMessage('');
    setCustomerId(null);

    try {
      const data = await customerRequest('/api/customer/lookup', {
        phone: normalizedPhone
      });

      if (data.customer) {
        setCustomerId(data.customer.customer_id);
        setCustomerName(data.customer.customer_name);
        setAccountStatus('found');
        setAccountMessage(
          `Welcome back, ${data.customer.customer_name}! Your customer account was found.`
        );
      } else {
        setAccountStatus('new');
        setAccountMessage(
          'No customer account was found for this number. We can create one when you place your order.'
        );
      }

      // Store the normalized number for later order submission.
      setCustomerPhone(normalizedPhone);
    } catch (err) {
      console.error('Customer lookup error:', err);
      setCheckoutError(
        err.message || 'Could not look up your customer account. Please try again.'
      );
    } finally {
      setIsLookingUp(false);
    }
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();

    if (items.length === 0 || isSubmitting) return;

    setCheckoutError('');

    const normalizedPhone = normalizePhoneNumber(customerPhone);

    // An account requires a valid phone number.
    if (checkoutType === 'account' && !normalizedPhone) {
      setCheckoutError(
        'Enter a valid phone number to use or create a customer account.'
      );
      return;
    }

    // SMS consent requires a valid phone number.
    if (smsConsent && !normalizedPhone) {
      setCheckoutError(
        'Enter a valid phone number before opting in to SMS notifications.'
      );
      return;
    }

    const finalName = customerName.trim();

    if (!finalName) {
      setCheckoutError('Enter a name for your order.');
      return;
    }

    setIsSubmitting(true);

    try {
      let finalCustomerId = null;

      // Only account checkout creates or associates a customer record.
      // Guest orders remain guest orders, even if a phone number is entered.
      if (checkoutType === 'account') {
        if (customerId) {
          // The lookup already found this customer.
          finalCustomerId = customerId;
        } else {
          // No existing account was found, so create one now.
          const customerData = await customerRequest('/api/customer', {
            customerName: finalName,
            phone: normalizedPhone
          });

          finalCustomerId = customerData.customer.customer_id;
        }
      }

      const finalPhone = normalizedPhone || null;

      // Build the order object, including the optional customer fields.
      const orderPayload = {
        employeeId: 0,
        customerName: finalName,
        totalPrice: total,
        customerId: finalCustomerId,
        customerPhone: finalPhone,
        smsConsent: Boolean(smsConsent && finalPhone),
        items: items.map((item) => ({
          productName: item.productName,
          selectAddOns: (item.addOns || []).map((name) => ({
            itemName: name,
            isAddition: true
          })),
          finalConstituentItems: [
            ...(item.constituentItems || []).filter(
              (name) => !(item.removed || []).includes(name)
            ),
            ...(item.addOns || [])
          ]
        }))
      };

      const response = await placeOrder(orderPayload);

      // Use the actual order ID returned by the backend.
      if (!response?.orderId) {
        throw new Error('The order was submitted, but no order ID was returned.');
      }

      const orderId = response.orderId;

      // Keep the existing local order history feature.
      addRecentOrder({
        orderId,
        customerName: finalName,
        phone: finalPhone || '',
        totalPrice: total,
        itemsSummary: items.map((item) => item.productName).join(', '),
        dateTime: new Date().toISOString(),
        items: [...items]
      });

      // Update the locally stored profile only for account customers.
      // Guest checkout does not create or update a customer account.
      if (checkoutType === 'account') {
        updateProfile({
          name: finalName,
          phone: normalizedPhone
        });
      }

      const placedItems = [...items];

      clearCart();
      setIsCheckingOut(false);

      onOrderSuccess({
        orderId,
        customerName: finalName,
        total,
        pickupTime: estimatedTime,
        itemsPlaced: placedItems
      });

    } catch (err) {
      console.error('Checkout error:', err);
      setCheckoutError(
        err.message ||
        'Could not process your order. Please try again or visit our counter.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className={`customer-cart-backdrop ${isMobile ? 'is-mobile-cart-backdrop' : ''} ${isSimulated ? 'is-simulated-backdrop' : ''}`}
      onClick={onClose}
    >
      <aside
        className={`customer-cart-panel ${isMobile ? 'is-mobile-cart-panel' : ''}`}
        onClick={(e) => e.stopPropagation()}
        aria-label="Your Bag"
      >
        {/* Cart Header */}
        <div className="cart-panel-header">
          <div className="cart-header-title-wrap">
            <span className="cart-header-icon">🛍️</span>
            <h2>{isCheckingOut ? 'Express Checkout' : 'Your Bag'}</h2>
          </div>

          <button
            className="cart-close-btn"
            onClick={onClose}
            aria-label="Close cart"
          >
            ✕
          </button>
        </div>

        {/* Content Area */}
        <div className="cart-panel-body">
          {!isCheckingOut ? (
            items.length === 0 ? (
              <div className="cart-empty-view">
                <span className="empty-cart-emoji">🧋</span>
                <h3>Your bag is empty</h3>
                <p>
                  Browse our handcrafted drinks and build your perfect order.
                </p>
                <button className="start-browsing-btn" onClick={onClose}>
                  Browse Menu
                </button>
              </div>
            ) : (
              <div className="cart-items-list">
                {items.map((item, idx) => (
                  <div key={idx} className="cart-item-card">
                    <div className="cart-item-thumb">
                      <DrinkIcon name={item.productName} size={44} />
                    </div>

                    <div className="cart-item-info">
                      <div className="cart-item-top">
                        <span className="cart-item-name">
                          {item.productName}
                        </span>
                        <span className="cart-item-price">
                          ${Number(item.itemTotal || 0).toFixed(2)}
                        </span>
                      </div>

                      <div className="cart-item-specs">
                        {item.sugar && (
                          <span className="spec-tag">{item.sugar}</span>
                        )}

                        {item.ice && (
                          <span className="spec-tag">{item.ice}</span>
                        )}

                        {item.removed && item.removed.length > 0 &&
                          item.removed.map((removedItem) => (
                            <span
                              key={removedItem}
                              className="spec-tag spec-tag--removed"
                            >
                              No {removedItem}
                            </span>
                          ))}
                      </div>

                      {item.addOns && item.addOns.length > 0 && (
                        <div className="cart-item-addons">
                          + {item.addOns.join(', ')}
                        </div>
                      )}

                      {item.notes && (
                        <div className="cart-item-notes">
                          <em>Note:</em> {item.notes}
                        </div>
                      )}

                      <div className="cart-item-actions">
                        <button
                          type="button"
                          className="cart-action-link"
                          onClick={() => {
                            onEditItem(item, idx);
                            onClose();
                          }}
                        >
                          Modify
                        </button>

                        <span className="cart-action-sep">•</span>

                        <button
                          type="button"
                          className="cart-action-link text-danger"
                          onClick={() => removeItem(idx)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <form
              id="checkout-form"
              className="checkout-step-form"
              onSubmit={handlePlaceOrder}
            >
              {checkoutError && (
                <div className="checkout-error-banner" role="alert">
                  ⚠️ {checkoutError}
                </div>
              )}

              {/* Pickup Time Estimate */}
              <div className="pickup-banner">
                <span className="pickup-icon">⏱️</span>
                <div>
                  <strong>Estimated Pickup: ~15 mins</strong>
                  <p>Ready around {estimatedTime} at the front counter.</p>
                </div>
              </div>

              {/* Guest vs. Account Selection */}
              <div className="checkout-section">
                <label className="checkout-label">
                  How would you like to check out?
                </label>

                <div className="payment-options">
                  <label
                    className={`payment-pill ${checkoutType === 'guest' ? 'active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="checkoutType"
                      value="guest"
                      checked={checkoutType === 'guest'}
                      onChange={() => handleCheckoutTypeChange('guest')}
                    />
                    <span className="payment-text">
                      Continue as Guest
                    </span>
                  </label>

                  <label
                    className={`payment-pill ${checkoutType === 'account' ? 'active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="checkoutType"
                      value="account"
                      checked={checkoutType === 'account'}
                      onChange={() => handleCheckoutTypeChange('account')}
                    />
                    <span className="payment-text">
                      Use / Create Customer Account
                    </span>
                  </label>
                </div>
              </div>

              {/* Customer Name */}
              <div className="checkout-section">
                <label
                  className="checkout-label"
                  htmlFor="checkout-customer-name"
                >
                  Name for Order <span className="required">*</span>
                </label>

                <input
                  id="checkout-customer-name"
                  type="text"
                  required
                  placeholder="E.g., Alex Smith"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="checkout-input"
                  maxLength={100}
                />
              </div>

              {/* Customer Phone */}
              <div className="checkout-section">
                <label
                  className="checkout-label"
                  htmlFor="checkout-customer-phone"
                >
                  {checkoutType === 'account'
                    ? 'Account Phone Number'
                    : 'Mobile Number (Optional)'}
                  {checkoutType === 'account' && (
                    <span className="required"> *</span>
                  )}
                </label>

                <input
                  id="checkout-customer-phone"
                  type="tel"
                  required={checkoutType === 'account'}
                  placeholder="(979) 555-1234"
                  value={customerPhone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className="checkout-input"
                  autoComplete="tel"
                />

                {checkoutType === 'account' && (
                  <div className="account-lookup-area">
                    <button
                      type="button"
                      className="cart-action-link"
                      onClick={handleAccountLookup}
                      disabled={isLookingUp || isSubmitting}
                    >
                      {isLookingUp
                        ? 'Looking up account...'
                        : 'Look Up Customer Account'}
                    </button>

                    {accountMessage && (
                      <p
                        className="account-status-message"
                        role="status"
                      >
                        {accountMessage}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Explicit SMS Consent */}
              <div className="checkout-section">
                <label className="checkout-label">
                  Order Notifications
                </label>

                <label className="sms-consent-option">
                  <input
                    type="checkbox"
                    checked={smsConsent}
                    onChange={(e) => setSmsConsent(e.target.checked)}
                  />

                  <span>
                    I agree to receive an SMS text message when my order is
                    ready for pickup. Message and data rates may apply.
                  </span>
                </label>

                <p className="sms-consent-note">
                  Providing your phone number does not automatically enroll
                  you in text notifications.
                </p>
              </div>

              {/* Payment Methods */}
              <div className="checkout-section">
                <label className="checkout-label">
                  Select Payment
                </label>

                <div className="payment-options">
                  <label
                    className={`payment-pill ${paymentMethod === 'apple-pay' ? 'active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="apple-pay"
                      checked={paymentMethod === 'apple-pay'}
                      onChange={() => setPaymentMethod('apple-pay')}
                    />
                    <span className="payment-text">
                      🍎 Apple Pay / Google Pay
                    </span>
                  </label>

                  <label
                    className={`payment-pill ${paymentMethod === 'card' ? 'active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="card"
                      checked={paymentMethod === 'card'}
                      onChange={() => setPaymentMethod('card')}
                    />
                    <span className="payment-text">
                      💳 Credit / Debit Card
                    </span>
                  </label>

                  <label
                    className={`payment-pill ${paymentMethod === 'counter' ? 'active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="counter"
                      checked={paymentMethod === 'counter'}
                      onChange={() => setPaymentMethod('counter')}
                    />
                    <span className="payment-text">
                      🏪 Pay at Store Pickup
                    </span>
                  </label>
                </div>

                {paymentMethod === 'card' && (
                  <div className="mock-card-box">
                    <input
                      type="text"
                      placeholder="Card number: •••• •••• •••• 4242"
                      disabled
                      value="•••• •••• •••• 4242"
                      className="mock-card-input"
                    />

                    <div className="mock-card-row">
                      <input
                        type="text"
                        placeholder="MM/YY"
                        disabled
                        value="12/28"
                        className="mock-card-input"
                      />

                      <input
                        type="text"
                        placeholder="CVC"
                        disabled
                        value="888"
                        className="mock-card-input"
                      />
                    </div>

                    <span className="mock-badge">
                      Mock Secure Checkout Sandbox
                    </span>
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Cart / Checkout Footer */}
        {items.length > 0 && (
          <div className="cart-panel-footer">
            <div className="cart-totals-breakdown">
              <div className="totals-row">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>

              <div className="totals-row">
                <span>Estimated Tax (8.25%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>

              <div className="totals-row grand-total">
                <strong>Total Due</strong>
                <strong className="grand-price">
                  ${total.toFixed(2)}
                </strong>
              </div>
            </div>

            {!isCheckingOut ? (
              <button
                type="button"
                className="cart-checkout-proceed-btn"
                onClick={() => setIsCheckingOut(true)}
              >
                Proceed to Checkout →
              </button>
            ) : (
              <div className="checkout-actions-row">
                <button
                  type="button"
                  className="back-to-bag-btn"
                  onClick={() => setIsCheckingOut(false)}
                  disabled={isSubmitting}
                >
                  ← Back to Bag
                </button>

                <button
                  type="submit"
                  form="checkout-form"
                  className="submit-order-btn"
                  disabled={isSubmitting || isLookingUp}
                >
                  {isSubmitting
                    ? 'Placing Order...'
                    : `Pay $${total.toFixed(2)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}