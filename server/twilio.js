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

        const bodyContent = message === 'sms_order_confirmation'
            ? 'Troupe 04 Boba: Your order is READY for pickup at the front counter! Enjoy! 🎉'
            : (message || 'Troupe 04 Boba: Order status updated.');

        const result = await client.messages.create({
            body: bodyContent,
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
