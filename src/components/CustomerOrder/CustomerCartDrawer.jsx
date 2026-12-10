import React, { useState } from 'react';
import { useCustomerCart } from './CustomerCartContext';
import { placeOrder } from '../../api';
import DrinkIcon from '../Kiosk/DrinkIcon';
import CustomerCheckout from '../CustomerCheckout';
import { expandCartItemsForOrder, isNonCustomizable } from '../../utils/drinkCategories';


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
    updateQuantity,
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
  const [paymentMethod, setPaymentMethod] = useState('apple-pay');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [customer, setCustomer] = useState({
    customerName: profile.name || 'Guest',
    customerId: null,
    customerPhone: profile.phone || null,
    customerEmail: profile.email || null,
    smsConsent: true,
    emailConsent: true,
    customerStatus: 'guest'
  });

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

  async function handlePlaceOrder(e) {
    e.preventDefault();

    if (items.length === 0 || isSubmitting) return;

    setCheckoutError('');

    const finalName = customer.customerName?.trim() || 'Online Guest';
    const finalPhone = customer.customerPhone ? customer.customerPhone.trim() : null;
    const finalEmail = customer.customerEmail ? customer.customerEmail.trim() : null;
    const finalSmsConsent = Boolean(customer.smsConsent && finalPhone);
    const finalEmailConsent = Boolean(customer.emailConsent && finalEmail);

    setIsSubmitting(true);

    try {
      let finalCustomerId = customer.customerId;

      // Create an account only for a new customer.
      if (customer.customerStatus === 'new' && (finalPhone || finalEmail)) {
        const response = await fetch('/api/customer', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({
            customerName: finalName,
            phone: finalPhone,
            email: finalEmail
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Could not create customer account.');
        }

        finalCustomerId = data.customer?.customer_id || null;
      }

      const orderPayload = {
        employeeId: 0,
        customerName: finalName,
        totalPrice: total,
        customerId: finalCustomerId,
        customerPhone: finalPhone,
        customerEmail: finalEmail,
        smsConsent: finalSmsConsent,
        emailConsent: finalEmailConsent,
        orderStatus: 'In Queue',
        items: expandCartItemsForOrder(items)
      };

      const response = await placeOrder(orderPayload);

      if (!response?.orderId) {
        throw new Error('The order was submitted, but no order ID was returned.');
      }

      const orderId = response.orderId;
      const placedItems = [...items];

      addRecentOrder({
        orderId,
        customerName: finalName,
        phone: finalPhone || '',
        email: finalEmail || '',
        totalPrice: total,
        itemsSummary: items
          .map((item) => ((item.quantity || 1) > 1 ? `${item.quantity}x ${item.productName}` : item.productName))
          .join(', '),
        dateTime: new Date().toISOString(),
        items: placedItems
      });

      // Save account details to the profile for account customers or when details entered
      if (customer.customerStatus === 'existing' || customer.customerStatus === 'new' || finalPhone || finalEmail) {
        updateProfile({
          name: finalName,
          phone: finalPhone || profile.phone || '',
          email: finalEmail || profile.email || ''
        });
      }

      clearCart();
      setIsCheckingOut(false);

      onOrderSuccess({
        orderId,
        customerName: finalName,
        customerPhone: finalPhone,
        customerEmail: finalEmail,
        smsConsent: finalSmsConsent,
        emailConsent: finalEmailConsent,
        total,
        pickupTime: estimatedTime,
        itemsPlaced: placedItems
      });

    } catch (err) {
      console.error('Checkout error:', err);
      setCheckoutError(
        err.message || 'Could not process your order. Please try again.'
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
                {items.map((item, idx) => {
                  const qty = item.quantity || 1;
                  const unitPrice = Number(item.unitPrice) || ((Number(item.itemTotal) || 0) / qty);
                  const nonCust = item.nonCustomizable || isNonCustomizable(item.productName);
                  return (
                  <div key={idx} className="cart-item-card">
                    <div className="cart-item-thumb">
                      <DrinkIcon name={item.productName} size={44} />
                    </div>

                    <div className="cart-item-info">
                      <div className="cart-item-top">
                        <span className="cart-item-name">
                          {qty > 1 ? `${qty}x ` : ''}{item.productName}
                        </span>
                        <span className="cart-item-price">
                          ${Number(item.itemTotal || 0).toFixed(2)}
                          {qty > 1 && (
                            <small style={{ display: 'block', fontSize: '0.7rem', color: '#64748b', fontWeight: 500, textAlign: 'right' }}>
                              ${unitPrice.toFixed(2)} ea
                            </small>
                          )}
                        </span>
                      </div>

                      {!nonCust && (
                        <div className="cart-item-specs">
                          <span className="spec-tag">
                            {item.size || 'Regular'}{item.temperature ? ` • ${item.temperature}` : ''}
                          </span>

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
                      )}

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

                      <div className="cart-item-actions" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          {!nonCust && (
                            <>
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
                            </>
                          )}

                          <button
                            type="button"
                            className="cart-action-link text-danger"
                            onClick={() => removeItem(idx)}
                          >
                            Remove
                          </button>
                        </div>

                        <div className="customer-qty-stepper customer-qty-stepper--sm">
                          <button
                            type="button"
                            className="customer-qty-btn customer-qty-btn--sm"
                            onClick={() => updateQuantity(idx, qty - 1)}
                            aria-label={`Decrease quantity of ${item.productName}`}
                          >
                            −
                          </button>
                          <span className="customer-qty-val customer-qty-val--sm">{qty}</span>
                          <button
                            type="button"
                            className="customer-qty-btn customer-qty-btn--sm"
                            onClick={() => updateQuantity(idx, qty + 1)}
                            aria-label={`Increase quantity of ${item.productName}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  );
                })}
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

              <CustomerCheckout
                onCustomerChange={setCustomer}
                initialEmail={profile.email || ''}
                initialPhone={profile.phone || ''}
                initialName={profile.name || ''}
              />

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
                  disabled={isSubmitting}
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