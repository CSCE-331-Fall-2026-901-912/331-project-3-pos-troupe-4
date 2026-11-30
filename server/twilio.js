const twilio = require('twilio');

function getClient() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    if (!accountSid || !authToken) {
        return null;
    }
    return twilio(accountSid, authToken);
}

async function sendSMS(to, message) {
    try {
        const client = getClient();
        if (!client) {
            console.warn('[Twilio] TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN not set. SMS skipped for:', to);
            return { sid: 'twilio-not-configured', status: 'skipped' };
        }

        const fromNumber = process.env.TWILIO_PHONE_NUMBER;
        if (!fromNumber) {
            console.warn('[Twilio] TWILIO_PHONE_NUMBER not set. SMS skipped for:', to);
            return { sid: 'twilio-no-from-number', status: 'skipped' };
        }

        // 5-second timeout so slow Twilio calls never stall the server or block email delivery
        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Twilio request timed out after 5000ms')), 5000)
        );

        // Send exact approved template message (e.g. 'sms_order_confirmation')
        const smsPromise = client.messages.create({
            body: message,
            from: fromNumber,
            to: to
        });

        const result = await Promise.race([smsPromise, timeoutPromise]);
        console.log('SMS sent:', result.sid);
        return result;
    } catch (error) {
        console.error('SMS Error:', error.message);
        return { sid: null, status: 'failed', error: error.message };
    }
}

module.exports = { sendSMS };
