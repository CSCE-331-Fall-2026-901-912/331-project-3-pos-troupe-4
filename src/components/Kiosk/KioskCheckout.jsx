import { useState } from "react";
import { placeOrder } from "../../api";
import { useKioskCart } from "./KioskCartHandling";
import CustomerCheckout from "../CustomerCheckout";
import { expandCartItemsForOrder, isNonCustomizable } from "../../utils/drinkCategories";
import "../../page-styles/KioskMainPage.css";

const KIOSK_EMPLOYEE_ID = 0;

export default function CheckoutPage({ onBack, onDone, onModify }) {
    const {
        items,
        updateQuantity,
        removeItem,
        clearCart,
        setCustomerName,
        subtotal,
        tax,
        total
    } = useKioskCart();

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    // Customer information is managed by the shared CustomerCheckout component.
    const [customer, setCustomer] = useState({
        customerName: 'Guest',
        customerId: null,
        customerEmail: null,
        emailConsent: false,
        customerStatus: 'idle'
    });

    async function handleSubmit() {
        if (submitting || items.length === 0) return;

        // Require the customer to explicitly choose guest or account checkout.
        if (customer.customerStatus === 'idle') {
            setError('Please choose guest checkout or enter your phone / email.');
            return;
        }

        setSubmitting(true);
        setError('');

        try {
            let finalCustomerId = customer.customerId;

            // Create an account if the customer lookup found no existing account.
            if (customer.customerStatus === 'new' && (customer.customerEmail || customer.customerPhone)) {
                const customerResponse = await fetch('/api/customer', {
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

                const customerData = await customerResponse.json();

                if (!customerResponse.ok) {
                    throw new Error(
                        customerData.error || 'Could not create customer account.'
                    );
                }

                finalCustomerId = customerData.customer?.customer_id || null;
            }

            // Build the order.
            const order = {
                employeeId: KIOSK_EMPLOYEE_ID,
                customerName: customer.customerName || 'Guest',
                totalPrice: total,
                customerId: finalCustomerId,
                customerPhone: customer.customerPhone || null,
                customerEmail: customer.customerEmail || null,
                smsConsent: Boolean(customer.smsConsent && customer.customerPhone),
                emailConsent: Boolean(customer.emailConsent && customer.customerEmail),

                items: expandCartItemsForOrder(items)
            };

            const response = await placeOrder(order);

            // Clear the cart after a successful order.
            clearCart();
            setCustomerName('');

            onDone(response?.orderId);

        } catch (err) {
            console.error('Error submitting order:', err);

            setError(
                err.message ||
                'Could not submit the order. Please try again or ask for assistance.'
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="checkout-container">
            <h2>Review Your Order Before Paying</h2>

            

            {items.length === 0 ? (
                <p className="checkout-empty">Your order is empty.</p>
            ) : (
                <ul className="checkout-list">
                    {items.map((item, index) => {
                        const qty = item.quantity || 1;
                        const unitPrice = Number(item.unitPrice) || ((Number(item.itemTotal) || 0) / qty);
                        const nonCust = item.nonCustomizable || isNonCustomizable(item.productName);
                        return (
                        <li key={index} className="checkout-item">
                            <div className="checkout-item-detail">
                                <span className="checkout-item-name">
                                    {qty > 1 ? `${qty}x ` : ''}{item.productName}
                                </span>

                                {!nonCust && (
                                    <span className="checkout-mod">
                                        {item.size || 'Regular'}{item.temperature ? ` • ${item.temperature}` : ''}
                                    </span>
                                )}

                                {(item.removed || []).map((name) => (
                                    <span
                                        key={name}
                                        className="checkout-mod removed"
                                    >
                                        No {name}
                                    </span>
                                ))}

                                {(item.addOns || []).map((name) => (
                                    <span
                                        key={name}
                                        className="checkout-mod added"
                                    >
                                        + {name}
                                    </span>
                                ))}

                                {item.ice && (
                                    <span className="checkout-mod">
                                        {item.ice}
                                    </span>
                                )}

                                {item.sugar && (
                                    <span className="checkout-mod">
                                        {item.sugar}
                                    </span>
                                )}
                            </div>

                            <span className="checkout-item-price">
                                ${Number(item.itemTotal || 0).toFixed(2)}
                                {qty > 1 && (
                                    <small style={{ display: 'block', fontSize: '0.76rem', color: '#64748b', fontWeight: 500 }}>
                                        ${unitPrice.toFixed(2)} ea
                                    </small>
                                )}
                            </span>

                            <div
                                className="checkout-item-actions"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    flexWrap: 'wrap'
                                }}
                            >
                                <div className="kiosk-qty-stepper">
                                    <button
                                        type="button"
                                        className="kiosk-qty-btn"
                                        style={{ width: '28px', height: '28px', fontSize: '1rem' }}
                                        onClick={() => updateQuantity(index, qty - 1)}
                                        aria-label={`Decrease quantity of ${item.productName}`}
                                    >
                                        −
                                    </button>
                                    <span className="kiosk-qty-val" style={{ fontSize: '0.95rem', minWidth: '20px' }}>{qty}</span>
                                    <button
                                        type="button"
                                        className="kiosk-qty-btn"
                                        style={{ width: '28px', height: '28px', fontSize: '1rem' }}
                                        onClick={() => updateQuantity(index, qty + 1)}
                                        aria-label={`Increase quantity of ${item.productName}`}
                                    >
                                        +
                                    </button>
                                </div>

                                {!nonCust && onModify && (
                                    <button
                                        type="button"
                                        className="btn btn--outline checkout-modify"
                                        onClick={() => onModify(item, index)}
                                    >
                                        Modify
                                    </button>
                                )}

                                <button
                                    type="button"
                                    className="checkout-remove"
                                    onClick={() => removeItem(index)}
                                    aria-label={`Remove ${item.productName} from order`}
                                >
                                    Remove
                                </button>
                            </div>
                        </li>
                        );
                    })}
                </ul>
            )}
            
            {/* Shared customer checkout component */}
            <CustomerCheckout
                onCustomerChange={(values) => {
                    setCustomer(values);
                    setError('');
                }}
            />

            {error && (
                <p className="kiosk-error" role="alert">
                    {error}
                </p>
            )}

            <footer className="checkout-footer">
                <button
                    type="button"
                    className="checkout-button"
                    onClick={onBack}
                    disabled={submitting}
                >
                    Back to menu
                </button>

                <div className="checkout-totals">
                    <span>Subtotal: ${subtotal.toFixed(2)}</span>
                    <span>Tax: ${tax.toFixed(2)}</span>
                    <strong className="checkout-total">
                        Total: ${total.toFixed(2)}
                    </strong>
                </div>

                <button
                    type="button"
                    className="checkout-button confirm"
                    onClick={handleSubmit}
                    disabled={
                        items.length === 0 ||
                        submitting ||
                        customer.customerStatus === 'idle'
                    }
                >
                    {submitting ? 'Placing order...' : 'Place order'}
                </button>
            </footer>
        </main>
    );
}