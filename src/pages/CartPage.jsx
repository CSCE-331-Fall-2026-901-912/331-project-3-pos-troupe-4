import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { placeOrder } from '../api';
import { useCart } from '../components/Cashier/CartHandling';
import CustomerCheckout from '../components/CustomerCheckout';

import '../page-styles/CashierCart.css';
import '../page-styles/Cashier.css';
import '../styles.css';

export default function CartPage() {
  const navigate = useNavigate();

  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
    tax,
    total
  } = useCart();

  const [employeeId, setEmployeeId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Customer information comes from the reusable CustomerCheckout component.
  const [customer, setCustomer] = useState({
    customerName: 'Guest',
    customerId: null,
    customerEmail: null,
    emailConsent: false,
    customerStatus: 'idle'
  });

  // Retrieve the currently logged-in cashier.
  useEffect(() => {
    async function getEmployee() {
      try {
        const response = await fetch('/api/auth/me', {
          credentials: 'include'
        });

        if (!response.ok) {
          throw new Error('Could not retrieve logged-in employee.');
        }

        const data = await response.json();

        const employee = data.employee || data.user || data;

        const id =
          employee.employee_id ??
          employee.employeeId ??
          employee.id;

        if (id == null) {
          throw new Error('Employee ID was not found.');
        }

        setEmployeeId(id);
      } catch (err) {
        console.error('Error retrieving employee:', err);
        setError(
          'Could not verify the logged-in employee. Please log in again.'
        );
      }
    }

    getEmployee();
  }, []);

  // Submit the order.
  async function handleSubmit() {
    if (submitting || items.length === 0) return;

    if (employeeId == null) {
      setError(
        'Could not verify the logged-in employee. Please log in again.'
      );
      return;
    }

    // Require an explicit guest or account selection.
    if (customer.customerStatus === 'idle') {
      setError(
        'Please choose Guest Checkout or enter customer contact information.'
      );
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      let finalCustomerId = customer.customerId;

      // Create a new customer account if lookup found no account.
      if (customer.customerStatus === 'new' && (customer.customerEmail || customer.customerPhone)) {
        const response = await fetch('/api/customer', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({
            customerName: customer.customerName,
            phone: customer.customerPhone,
            email: customer.customerEmail
          })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.error || 'Could not create customer account.'
          );
        }

        finalCustomerId = data.customer?.customer_id || null;
      }

      // Build the order using the selected customer information.
      // Expand items by quantity so database records each cup individually
      const expandedItems = items.flatMap((item) => {
        const singleItem = {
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
        };
        const count = Math.max(1, parseInt(item.quantity, 10) || 1);
        return Array.from({ length: count }, () => singleItem);
      });

      const order = {
        employeeId,
        customerName: customer.customerName,
        customerId: finalCustomerId,
        customerPhone: customer.customerPhone || null,
        customerEmail: customer.customerEmail || null,
        smsConsent: Boolean(customer.smsConsent && customer.customerPhone),
        emailConsent: Boolean(customer.emailConsent && customer.customerEmail),
        totalPrice: total,
        items: expandedItems
      };

      const response = await placeOrder(order);

      // Clear the cart only after a successful submission.
      clearCart();

      navigate('/cashier', {
        state: { orderId: response?.orderId }
      });

    } catch (err) {
      console.error('Error submitting order:', err);

      setError(
        err.message || 'Could not submit the order. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="main" className="summary">
      <h2>Order Summary &amp; Confirmation</h2>

      <p className="muted">
        Customer: {customer.customerName}
      </p>

      {/* Order Items */}
      <div className="summary__list">
        {items.map((item, index) => {
          const qty = item.quantity || 1;
          const unitPrice = item.unitPrice || ((item.itemTotal || 0) / qty);
          const isLarge = item.size === 'Large';
          const isHot = item.temperature === 'Hot' || (item.ice && item.ice.includes('Hot'));

          return (
            <div key={index} className="summary__item">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <strong>{item.productName}</strong>
                  <span className={`cashier__size-pill ${isLarge ? 'cashier__size-pill--large' : 'cashier__size-pill--regular'}`}>
                    {isLarge ? 'Large (24oz)' : 'Regular (16oz)'}
                  </span>
                  {isHot && (
                    <span className="cashier__temp-pill">🔥 Hot</span>
                  )}
                </div>

                {item.addOns?.length > 0 && (
                  <div className="summary__detail">
                    Add-ins: {item.addOns.join(', ')}
                  </div>
                )}

                {item.removed?.length > 0 && (
                  <div className="summary__detail">
                    Removed: {item.removed.join(', ')}
                  </div>
                )}

                {item.ice && (
                  <div className="summary__detail">
                    {item.ice}
                  </div>
                )}

                {item.sugar && (
                  <div className="summary__detail">
                    {item.sugar}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                {/* Quantity Stepper */}
                <div className="cashier__qty-ctrl">
                  <button
                    type="button"
                    className="cashier__qty-btn"
                    onClick={() => updateQuantity(index, qty - 1)}
                    title="Decrease quantity"
                    aria-label={`Decrease quantity of ${item.productName}`}
                  >
                    −
                  </button>
                  <span className="cashier__qty-count">{qty}</span>
                  <button
                    type="button"
                    className="cashier__qty-btn"
                    onClick={() => updateQuantity(index, qty + 1)}
                    title="Increase quantity"
                    aria-label={`Increase quantity of ${item.productName}`}
                  >
                    +
                  </button>
                </div>

                <div style={{ textAlign: 'right', minWidth: '70px' }}>
                  <div style={{ fontWeight: 700, color: 'var(--primary-color, #2E6F5E)' }}>
                    ${(item.itemTotal || 0).toFixed(2)}
                  </div>
                  {qty > 1 && (
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      ${unitPrice.toFixed(2)} ea
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn--outline"
                  style={{
                    padding: '4px 10px',
                    fontSize: '0.82rem'
                  }}
                  onClick={() =>
                    navigate('/cashier', {
                      state: {
                        modifyProduct: {
                          name: item.productName,
                          price: unitPrice,
                          constituentItems: item.constituentItems || []
                        },
                        editIndex: index,
                        existingItem: item
                      }
                    })
                  }
                >
                  Modify
                </button>

                <button
                  type="button"
                  className="btn btn--outline"
                  style={{
                    padding: '4px 8px',
                    fontSize: '0.82rem',
                    color: '#dc2626'
                  }}
                  onClick={() => removeItem(index)}
                  title="Remove item"
                  aria-label={`Remove ${item.productName}`}
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Order Totals */}
      <div className="summary__end">
        <span>Subtotal: ${subtotal.toFixed(2)}</span>
        <span>Tax: ${tax.toFixed(2)}</span>
        <strong>Grand Total: ${total.toFixed(2)}</strong>
      </div>

      {/* Reusable Customer Selection */}
      <CustomerCheckout
        isCashier={true}
        onCustomerChange={(values) => {
          setCustomer(values);
          setError('');
        }}
      />

      {/* Submission Error */}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {/* Actions */}
      <div className="cashier__actions">
        <button
          type="button"
          className="btn btn--outline"
          onClick={() => navigate('/cashier')}
        >
          &larr; Back to Order
        </button>

        <button
          type="button"
          className="btn btn--primary"
          onClick={handleSubmit}
          disabled={
            submitting ||
            employeeId == null ||
            items.length === 0
          }
        >
          {submitting
            ? 'Submitting...'
            : 'Confirm & Submit Order'}
        </button>
      </div>
    </div>
  );
}