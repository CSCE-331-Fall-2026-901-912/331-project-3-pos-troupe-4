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

        // Send exact approved template message (e.g. 'sms_order_confirmation')
        const result = await client.messages.create({
            body: message,
            from: fromNumber,
            to: to
        });

        console.log('SMS sent:', result.sid);
        return result;
    } catch (error) {
        console.error('SMS Error:', error.message);
        throw error;
    }
}

module.exports = { sendSMS };
