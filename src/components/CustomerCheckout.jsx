import { useState } from 'react';
import { handleCustomerLookup } from '../api';
import './CustomerCheckout.css';

function validateEmail(val) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim());
}

export default function CustomerCheckout({ onCustomerChange }) {
    const [step, setStep] = useState('choice');
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [customerId, setCustomerId] = useState(null);
    const [status, setStatus] = useState('idle');
    const [emailConsent, setEmailConsent] = useState(true);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    function updateParent(values) {
        onCustomerChange?.(values);
    }

    function continueAsGuest() {
        setStatus('guest');
        setName('');
        setEmail('');
        setCustomerId(null);
        setEmailConsent(false);
        setMessage('');
        setStep('complete');

        updateParent({
            customerName: 'Guest',
            customerId: null,
            customerEmail: null,
            customerPhone: null,
            emailConsent: false,
            smsConsent: false,
            customerStatus: 'guest'
        });
    }

    async function lookupCustomer() {
        const cleanEmail = email.trim().toLowerCase();

        if (!cleanEmail || !validateEmail(cleanEmail)) {
            setMessage('Please enter a valid email address.');
            return;
        }

        setLoading(true);
        setMessage('');

        try {
            const data = await handleCustomerLookup(cleanEmail);
            setEmail(cleanEmail);

            if (data?.customer) {
                const customer = data.customer;
                setName(customer.customer_name);
                setCustomerId(customer.customer_id);
                setStatus('existing');
                setMessage(`Welcome back, ${customer.customer_name}!`);

                updateParent({
                    customerName: customer.customer_name,
                    customerId: customer.customer_id,
                    customerEmail: cleanEmail,
                    customerPhone: cleanEmail,
                    emailConsent: true,
                    smsConsent: false,
                    customerStatus: 'existing'
                });
            } else {
                setName('');
                setCustomerId(null);
                setStatus('new');
                setMessage('Welcome! What should we call you?');
            }
        } catch (err) {
            setMessage(err.message || 'Could not look up your account.');
        } finally {
            setLoading(false);
        }
    }

    function continueWithAccount() {
        if (status !== 'existing' && status !== 'new') {
            setMessage('Please look up your email first.');
            return;
        }

        if (status === 'new' && !name.trim()) {
            setMessage('Please enter your name.');
            return;
        }

        setStep('complete');

        updateParent({
            customerName: name.trim() || 'Guest',
            customerId,
            customerEmail: email.trim(),
            customerPhone: email.trim(),
            emailConsent,
            smsConsent: false,
            customerStatus: status
        });
    }

    function updateConsent(checked) {
        setEmailConsent(checked);

        updateParent({
            customerName: name.trim() || 'Guest',
            customerId,
            customerEmail: email.trim(),
            customerPhone: email.trim(),
            emailConsent: checked,
            smsConsent: false,
            customerStatus: status
        });
    }

    return (
        <section className="customer-entry">
            {step === 'choice' && (
                <>
                    <h2>Welcome!</h2>
                    <p>How would you like to receive your receipt & updates?</p>

                    <div className="customer-entry__choices">
                        <button
                            type="button"
                            className="customer-entry__button customer-entry__button--primary"
                            onClick={() => setStep('email')}
                        >
                            <strong>Enter email address</strong>
                            <small>Live updates & receipts</small>
                        </button>

                        <button
                            type="button"
                            className="customer-entry__button"
                            onClick={continueAsGuest}
                        >
                            <strong>Continue as guest</strong>
                            <small>No email required</small>
                        </button>
                    </div>
                </>
            )}

            {step === 'email' && (
                <>
                    <h2>Enter your email</h2>
                    <p>We will email your receipt and live order updates.</p>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            setStatus('idle');
                            setCustomerId(null);
                            setName('');
                            setMessage('');
                        }}
                        placeholder="you@example.com"
                        autoComplete="email"
                    />

                    <button
                        type="button"
                        className="customer-entry__button customer-entry__button--primary"
                        onClick={lookupCustomer}
                        disabled={loading}
                    >
                        {loading ? 'Looking up...' : 'Continue'}
                    </button>

                    {message && <p>{message}</p>}

                    {status === 'new' && (
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                            maxLength={100}
                        />
                    )}

                    {status === 'existing' && (
                        <p className="customer-entry__welcome">
                            Welcome back, {name}!
                        </p>
                    )}

                    {(status === 'existing' ||
                        (status === 'new' && name.trim())) && (
                        <>
                            <label className="customer-sms-consent customer-email-consent">
                                <input
                                    type="checkbox"
                                    checked={emailConsent}
                                    onChange={(e) => updateConsent(e.target.checked)}
                                />
                                Email me live order status updates & receipt
                            </label>

                            <button
                                type="button"
                                className="customer-entry__button customer-entry__button--primary"
                                onClick={continueWithAccount}
                            >
                                Continue to checkout
                            </button>
                        </>
                    )}

                    <button
                        type="button"
                        className="customer-entry__back"
                        onClick={() => {
                            setStep('choice');
                            setStatus('guest');
                            setMessage('');
                        }}
                    >
                        Back
                    </button>
                </>
            )}

            {step === 'complete' && (
                <div>
                    <h3>
                        {status === 'guest'
                            ? 'Continuing as guest'
                            : `Updates sending to: ${email}`}
                    </h3>
                    <button
                        type="button"
                        className="customer-entry__back"
                        onClick={() => setStep('choice')}
                    >
                        Change customer information
                    </button>
                </div>
            )}
        </section>
    );
}