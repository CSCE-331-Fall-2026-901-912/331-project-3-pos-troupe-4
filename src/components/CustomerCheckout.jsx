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
    const [mode, setMode] = useState(hasInitialContact ? 'contact' : null);
    const [phone, setPhone] = useState(initialPhone || '');
    const [email, setEmail] = useState(initialEmail || '');
    const [name, setName] = useState(initialName || '');
    const [customerId, setCustomerId] = useState(null);
    const [status, setStatus] = useState(hasInitialContact ? 'existing' : 'idle');
    const [smsConsent, setSmsConsent] = useState(true);
    const [emailConsent, setEmailConsent] = useState(true);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    function selectGuest() {
        setMode('guest');
        setStatus('guest');
        setMessage('');
        onCustomerChange?.({
            customerName: 'Guest',
            customerId: null,
            customerPhone: null,
            customerEmail: null,
            smsConsent: false,
            emailConsent: false,
            customerStatus: 'guest'
        });
    }

    function selectContact() {
        setMode('contact');
        const nextStatus = status === 'guest' || status === 'idle' ? 'new' : status;
        if (status === 'guest') setStatus('new');
        const normalizedPhone = normalizePhoneNumber(phone);
        const cleanEmail = email.trim();
        const cleanName = name.trim();
        onCustomerChange?.({
            customerName: cleanName || 'Guest',
            customerId,
            customerPhone: normalizedPhone || (phone.trim() ? phone.trim() : null),
            customerEmail: cleanEmail || null,
            smsConsent: Boolean(smsConsent && (normalizedPhone || phone.trim())),
            emailConsent: Boolean(emailConsent && cleanEmail),
            customerStatus: nextStatus
        });
    }

    // Automatically sync contact info to parent whenever user modifies fields in contact mode
    useEffect(() => {
        if (mode === 'contact') {
            const normalizedPhone = normalizePhoneNumber(phone);
            const cleanEmail = email.trim();
            const cleanName = name.trim();
            onCustomerChange?.({
                customerName: cleanName || 'Guest',
                customerId,
                customerPhone: normalizedPhone || (phone.trim() ? phone.trim() : null),
                customerEmail: cleanEmail || null,
                smsConsent: Boolean(smsConsent && (normalizedPhone || phone.trim())),
                emailConsent: Boolean(emailConsent && cleanEmail),
                customerStatus: status === 'guest' || status === 'idle' ? 'new' : status
            });
        }
    }, [mode, phone, email, name, customerId, status, smsConsent, emailConsent]);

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
                setMessage(`Account found: ${customer.customer_name}`);
            } else {
                setStatus('new');
                setMessage('No account found. We will save this contact!');
            }
        } catch (err) {
            setMessage(err.message || 'Could not look up account.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="customer-entry">
            <div className="customer-entry__header">
                <h2>{isCashier ? 'Customer Notifications & Receipt' : 'Order Updates & Receipt'}</h2>
                <p>
                    {isCashier
                        ? 'Choose how to handle the customer\'s order updates & digital receipt.'
                        : 'How would you like to receive your receipt and order updates?'}
                </p>
            </div>

            <div className="customer-entry__choices">
                <button
                    type="button"
                    className={`customer-choice-card ${mode === 'guest' ? 'customer-choice-card--active' : ''}`}
                    onClick={selectGuest}
                >
                    <span className="customer-choice-card__title">
                        {isCashier ? 'Guest Checkout' : 'Continue as Guest'}
                    </span>
                    <span className="customer-choice-card__sub">
                        {isCashier ? 'No contact recorded' : 'No account needed'}
                    </span>
                </button>

                <button
                    type="button"
                    className={`customer-choice-card ${mode === 'contact' ? 'customer-choice-card--active' : ''}`}
                    onClick={selectContact}
                >
                    <span className="customer-choice-card__title">
                        {isCashier ? 'Customer Phone / Email' : 'Enter Phone / Email'}
                    </span>
                    <span className="customer-choice-card__sub">
                        Text updates &amp; digital receipts
                    </span>
                </button>
            </div>

            {mode === 'guest' && (
                <div className="customer-entry__status-banner">
                    <span>✓ Order will be placed as <strong>Guest</strong>. No contact information will be recorded.</span>
                </div>
            )}

            {mode === 'contact' && (
                <div className="customer-entry__form">
                    <div className="checkout-field">
                        <label className="checkout-field__label">
                            {isCashier ? 'Customer Phone Number' : 'Phone Number'}
                        </label>
                        <div className="checkout-field__row">
                            <input
                                type="tel"
                                className="checkout-input"
                                value={phone}
                                onChange={(e) => {
                                    setPhone(e.target.value);
                                    if (status !== 'existing') setStatus('idle');
                                    setMessage('');
                                }}
                                placeholder="(555) 123-4567"
                            />
                            <button
                                type="button"
                                className="btn btn--outline checkout-lookup-btn"
                                onClick={lookupCustomer}
                                disabled={loading || (!phone && !email)}
                            >
                                {loading ? 'Checking...' : 'Find Account'}
                            </button>
                        </div>
                    </div>

                    <div className="checkout-field">
                        <label className="checkout-field__label">
                            {isCashier ? 'Customer Email' : 'Email Address'}
                        </label>
                        <input
                            type="email"
                            className="checkout-input"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                if (status !== 'existing') setStatus('idle');
                                setMessage('');
                            }}
                            placeholder="name@example.com"
                        />
                    </div>

                    <div className="checkout-field">
                        <label className="checkout-field__label">
                            {isCashier ? 'Customer Name' : 'Your Name'}
                        </label>
                        <input
                            type="text"
                            className="checkout-input"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Alex"
                            maxLength={100}
                        />
                    </div>

                    {message && (
                        <div className={`checkout-alert ${status === 'existing' ? 'checkout-alert--success' : 'checkout-alert--info'}`}>
                            {message}
                        </div>
                    )}

                    <div className="checkout-consents">
                        <label className="checkout-checkbox-label">
                            <input
                                type="checkbox"
                                checked={smsConsent}
                                onChange={(e) => setSmsConsent(e.target.checked)}
                            />
                            <span>{isCashier ? 'Customer agrees to receive SMS text notifications' : 'I agree to receive SMS text notifications'}</span>
                        </label>

                        <label className="checkout-checkbox-label">
                            <input
                                type="checkbox"
                                checked={emailConsent}
                                onChange={(e) => setEmailConsent(e.target.checked)}
                            />
                            <span>{isCashier ? 'Email customer live order updates & digital receipts' : 'Email me live order updates & digital receipts'}</span>
                        </label>
                    </div>
                </div>
            )}
        </section>
    );
}