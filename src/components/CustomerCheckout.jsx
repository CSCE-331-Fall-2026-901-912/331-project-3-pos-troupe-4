import { useState } from 'react';
import { handlePhoneLookup } from '../api';
import './CustomerCheckout.css';

function normalizePhoneNumber(phone) {
    const cleaned = phone.trim().replace(/[^\d+]/g, '');

    if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
        return cleaned;
    }

    const digits = cleaned.replace(/\D/g, '');

    if (digits.length === 10) {
        return `+1${digits}`;
    }

    if (digits.length === 11 && digits.startsWith('1')) {
        return `+${digits}`;
    }
    return null;
}

export default function CustomerCheckout({ onCustomerChange }) {
    const [step, setStep] = useState('choice');
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [customerId, setCustomerId] = useState(null);
    const [status, setStatus] = useState('idle');
    const [smsConsent, setSmsConsent] = useState(false);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    function updateParent(values) {
        onCustomerChange?.(values);
    }

    function continueAsGuest() {
        setStatus('guest');
        setName('');
        setPhone('');
        setCustomerId(null);
        setSmsConsent(false);
        setMessage('');
        setStep('complete');

        updateParent({
            customerName: 'Guest',
            customerId: null,
            customerPhone: null,
            smsConsent: false,
            customerStatus: 'guest'
        });
    }

    async function lookupCustomer() {
        const normalizedPhone = normalizePhoneNumber(phone);

        if (!normalizedPhone) {
            setMessage('Please enter a valid phone number.');
            return;
        }

        setLoading(true);
        setMessage('');

        try {
            const data = await handlePhoneLookup(normalizedPhone);

            setPhone(normalizedPhone);

            if (data.customer) {
                const customer = data.customer;

                setName(customer.customer_name);
                setCustomerId(customer.customer_id);
                setStatus('existing');
                setMessage(`Welcome back, ${customer.customer_name}!`);

                updateParent({
                    customerName: customer.customer_name,
                    customerId: customer.customer_id,
                    customerPhone: normalizedPhone,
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
            setMessage('Please look up your phone number first.');
            return;
        }

        if (status === 'new' && !name.trim()) {
            setMessage('Please enter your name.');
            return;
        }

        setStep('complete');

        updateParent({
            customerName: name.trim(),
            customerId,
            customerPhone: phone,
            smsConsent,
            customerStatus: status
        });
    }

    function updateConsent(checked) {
        setSmsConsent(checked);

        updateParent({
            customerName: name.trim(),
            customerId,
            customerPhone: phone,
            smsConsent: checked,
            customerStatus: status
        });
    }

    return (
        <section className="customer-entry">
            {step === 'choice' && (
                <>
                    <h2>Welcome!</h2>
                    <p>How would you like to continue?</p>

                    <div className="customer-entry__choices">
                        <button
                            type="button"
                            className="customer-entry__button customer-entry__button--primary"
                            onClick={() => setStep('phone')}
                        >
                            <strong>Enter phone number</strong>
                            <small>Find or create your account</small>
                        </button>

                        <button
                            type="button"
                            className="customer-entry__button"
                            onClick={continueAsGuest}
                        >
                            <strong>Continue as guest</strong>
                            <small>No account required</small>
                        </button>
                    </div>
                </>
            )}

            {step === 'phone' && (
                <>
                    <h2>Enter your phone number</h2>
                    <input
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                            setPhone(e.target.value);
                            setStatus('idle');
                            setCustomerId(null);
                            setName('');
                            setSmsConsent(false);
                            setMessage('');
                        }}
                        placeholder="(123) 456-7890"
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
                            <label className="customer-sms-consent">
                                <input
                                    type="checkbox"
                                    checked={smsConsent}
                                    onChange={(e) => updateConsent(e.target.checked)}
                                />
                                I agree to receive SMS order notifications.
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
                            : `Welcome, ${name}!`}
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