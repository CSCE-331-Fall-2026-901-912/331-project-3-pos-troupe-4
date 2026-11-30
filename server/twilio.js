const twilio = require('twilio');

function normalizePhoneNumber(phone) {
    if (!phone) return null;
    const cleaned = String(phone).trim().replace(/[^\d+]/g, '');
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
    return phone;
}

let client = null;
function getTwilioClient() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    if (accountSid && authToken && !client) {
        try {
            client = twilio(accountSid, authToken);
        } catch (err) {
            console.warn('[Twilio] Failed to initialize client:', err.message);
        }
    }
    return client;
}

async function sendSMS(to, message) {
    const normalizedTo = normalizePhoneNumber(to);
    const fromPhone = process.env.TWILIO_PHONE_NUMBER;
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!accountSid || !authToken || !fromPhone) {
        console.log(`[SMS Service] (In-App Gateway) Target: ${normalizedTo} | Message: "${message}"`);
        console.log(`[SMS Service] Notice: Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in .env to dispatch live carrier texts.`);
        return {
            simulated: true,
            sid: `SIM-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
            message: 'Recorded in live notification thread'
        };
    }

    try {
        const twClient = getTwilioClient();
        if (!twClient) throw new Error('Twilio client uninitialized');

        const result = await twClient.messages.create({
            body: message,
            from: fromPhone,
            to: normalizedTo
        });

        console.log(`[Twilio SMS] Real text successfully dispatched to ${normalizedTo}! SID: ${result.sid}`);
        return { success: true, sid: result.sid, provider: 'twilio' };
    } catch (error) {
        console.error(`[Twilio SMS Error] Could not send live text to ${normalizedTo}:`, error.message);
        return {
            success: false,
            error: error.message,
            sid: `ERR-${Date.now()}`,
            simulated: true
        };
    }
}

module.exports = { sendSMS, normalizePhoneNumber };