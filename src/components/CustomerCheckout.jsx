import { useState, useEffect } from 'react';
import { handlePhoneLookup, handleCustomerLookup } from '../api';
import './CustomerCheckout.css';

function normalizePhoneNumber(phone) {
    if (!phone) return null;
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

export default function CustomerCheckout({
    onCustomerChange,
    initialEmail = '',
    initialPhone = '',
    initialName = '',
    isCashier = false
}) {
    const hasInitialContact = Boolean(initialEmail || initialPhone);
    const [step, setStep] = useState(hasInitialContact ? 'contact' : 'choice');
    const [phone, setPhone] = useState(initialPhone || '');
    const [email, setEmail] = useState(initialEmail || '');
    const [name, setName] = useState(initialName || '');
    const [customerId, setCustomerId] = useState(null);
    const [status, setStatus] = useState(hasInitialContact ? 'existing' : 'idle');
    const [smsConsent, setSmsConsent] = useState(true);
    const [emailConsent, setEmailConsent] = useState(true);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    function updateParent(values) {
        onCustomerChange?.(values);
    }

    // Automatically sync contact info to parent whenever user modifies fields
    useEffect(() => {
        if (step === 'contact') {
            const normalizedPhone = normalizePhoneNumber(phone);
            const cleanEmail = email.trim();
            const cleanName = name.trim();
            updateParent({
                customerName: cleanName || 'Guest',
                customerId,
                customerPhone: normalizedPhone || (phone.trim() ? phone.trim() : null),
                customerEmail: cleanEmail || null,
                smsConsent: Boolean(smsConsent && (normalizedPhone || phone.trim())),
                emailConsent: Boolean(emailConsent && cleanEmail),
                customerStatus: status === 'idle' ? 'new' : status
            });
        }
    }, [step, phone, email, name, customerId, status, smsConsent, emailConsent]);

    function continueAsGuest() {
        setStatus('guest');
        setName('');
        setPhone('');
        setEmail('');
        setCustomerId(null);
        setSmsConsent(false);
        setEmailConsent(false);
        setMessage('');
        setStep('complete');

        updateParent({
            customerName: 'Guest',
            customerId: null,
            customerPhone: null,
            customerEmail: null,
            smsConsent: false,
            emailConsent: false,
            customerStatus: 'guest'
        });
    }

    async function lookupCustomer() {
        const normalizedPhone = normalizePhoneNumber(phone);
        const cleanEmail = email.trim();

        if (!normalizedPhone && !cleanEmail) {
            setMessage('Please enter a phone number or email address.');
            return;
        }

        setLoading(true);
        setMessage('');

        try {
            let data = null;
            if (normalizedPhone) {
                data = await handlePhoneLookup(normalizedPhone);
                setPhone(normalizedPhone);
            } else if (cleanEmail) {
                data = await handleCustomerLookup(cleanEmail);
            }

            if (data?.customer) {
                const customer = data.customer;
                setName(customer.customer_name);
                setCustomerId(customer.customer_id);
                if (customer.email && !email) setEmail(customer.email);
                if (customer.phone_number && !phone) setPhone(customer.phone_number);
                setStatus('existing');
                setMessage(`Welcome back, ${customer.customer_name}!`);

                updateParent({
                    customerName: customer.customer_name,
                    customerId: customer.customer_id,
                    customerPhone: normalizedPhone || customer.phone_number || null,
                    customerEmail: cleanEmail || customer.email || null,
                    smsConsent,
                    emailConsent,
                    customerStatus: 'existing'
                });
            } else {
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
        const normalizedPhone = normalizePhoneNumber(phone);
        const cleanEmail = email.trim();

        if (status === 'new' && !name.trim()) {
            setMessage('Please enter your name.');
            return;
        }

        if (!normalizedPhone && !cleanEmail) {
            setMessage('Please enter at least a phone number or email address.');
            return;
        }

        setStep('complete');

        updateParent({
            customerName: name.trim() || 'Guest',
            customerId,
            customerPhone: normalizedPhone || (phone ? phone.trim() : null),
            customerEmail: cleanEmail || null,
            smsConsent: Boolean(smsConsent && normalizedPhone),
            emailConsent: Boolean(emailConsent && cleanEmail),
            customerStatus: status === 'idle' ? 'new' : status
        });
    }

    return (
        <section className="customer-entry">
            {step === 'choice' && (
                <>
                    <h2>{isCashier ? 'Customer Notifications' : 'Welcome!'}</h2>
                    <p>
                        {isCashier
                            ? 'How would the customer like to receive their receipt & order updates?'
                            : 'How would you like to receive your receipt & order updates?'}
                    </p>

                    <div className="customer-entry__choices">
                        <button
                            type="button"
                            className="customer-entry__button customer-entry__button--primary"
                            onClick={() => setStep('contact')}
                        >
                            <strong>{isCashier ? 'Enter customer phone / email' : 'Enter phone / email'}</strong>
                            <small>{isCashier ? 'Text updates & email receipts' : 'Text updates, email receipts'}</small>
                        </button>

                        <button
                            type="button"
                            className="customer-entry__button"
                            onClick={continueAsGuest}
                        >
                            <strong>Continue as guest</strong>
                            <small>{isCashier ? 'No contact recorded' : 'No account required'}</small>
                        </button>
                    </div>
                </>
            )}

            {step === 'contact' && (
                <>
                    <h2>{isCashier ? 'Customer Notification Details' : 'Account & Notification Details'}</h2>
                    <p>
                        {isCashier
                            ? 'Enter customer phone for text updates, email for digital receipt, or both.'
                            : 'Enter phone for text updates, email for receipt, or both.'}
                    </p>

                    <input
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                            setPhone(e.target.value);
                            setStatus('idle');
                            setMessage('');
                        }}
                        placeholder="Phone: (123) 456-7890"
                    />

                    <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            setStatus('idle');
                            setMessage('');
                        }}
                        placeholder="Email: customer@example.com"
                    />

                    <button
                        type="button"
                        className="customer-entry__button customer-entry__button--primary"
                        onClick={lookupCustomer}
                        disabled={loading}
                    >
                        {loading ? 'Looking up...' : 'Find / Verify Account'}
                    </button>

                    {message && <p>{message}</p>}

                    {(status === 'new' || status === 'idle') && (
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={isCashier ? 'Customer name' : 'Your name'}
                            maxLength={100}
                        />
                    )}

                    {status === 'existing' && (
                        <p className="customer-entry__welcome">
                            {isCashier ? `Customer found: ${name}!` : `Welcome back, ${name}!`}
                        </p>
                    )}

                    <div style={{ marginTop: '10px', textAlign: 'left' }}>
                        <label className="customer-sms-consent" style={{ margin: '6px 0' }}>
                            <input
                                type="checkbox"
                                checked={smsConsent}
                                onChange={(e) => setSmsConsent(e.target.checked)}
                            />
                            {isCashier
                                ? 'Customer agrees to receive SMS text notifications'
                                : 'I agree to receive SMS text notifications'}
                        </label>

                        <label className="customer-email-consent" style={{ margin: '6px 0' }}>
                            <input
                                type="checkbox"
                                checked={emailConsent}
                                onChange={(e) => setEmailConsent(e.target.checked)}
                            />
                            {isCashier
                                ? 'Email customer live order updates & digital receipts'
                                : 'Email me live order updates & digital receipts'}
                        </label>
                    </div>

                    <button
                        type="button"
                        className="customer-entry__button customer-entry__button--primary"
                        style={{ marginTop: '12px' }}
                        onClick={continueWithAccount}
                    >
                        {isCashier ? 'Confirm customer details' : 'Continue to checkout'}
                    </button>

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
                            ? (isCashier ? 'Customer: Guest' : 'Continuing as guest')
                            : (isCashier ? `Customer: ${name || 'Saved Customer'}` : `Welcome, ${name || 'Friend'}!`)}
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '4px 0 10px' }}>
                        {status === 'guest'
                            ? (isCashier ? 'No customer contact saved' : 'No phone or email saved')
                            : `Updates: ${[phone ? '📱 Texts' : null, email ? '✉️ Email' : null].filter(Boolean).join(' & ') || 'In-app tracker'}`}
                    </p>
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