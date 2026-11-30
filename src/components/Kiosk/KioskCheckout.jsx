import { useState } from "react";
import { placeOrder } from "../../api";
import { useKioskCart } from "./KioskCartHandling";
import CustomerCheckout from "../CustomerCheckout";
import "../../page-styles/KioskMainPage.css";

const KIOSK_EMPLOYEE_ID = 0;

export default function CheckoutPage({ onBack, onDone, onModify }) {
    const {
        items,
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
            setError('Please choose guest checkout or enter your email address.');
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
            <h2>Your order</h2>

            

            {items.length === 0 ? (
                <p className="checkout-empty">Your order is empty.</p>
            ) : (
                <ul className="checkout-list">
                    {items.map((item, index) => (
                        <li key={index} className="checkout-item">
                            <div className="checkout-item-detail">
                                <span className="checkout-item-name">
                                    {item.productName}
                                </span>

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
                                ${item.itemTotal.toFixed(2)}
                            </span>

                            <div
                                className="checkout-item-actions"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                }}
                            >
                                {onModify && (
                                    <button
                                        type="button"
                                        className="btn btn--outline"
                                        style={{
                                            padding: '6px 14px',
                                            fontSize: '0.85rem',
                                            minHeight: 'auto'
                                        }}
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
                    ))}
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