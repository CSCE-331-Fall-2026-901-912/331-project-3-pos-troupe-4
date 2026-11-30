const twilio = require('twilio');

const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

async function sendSMS(to, templateName = 'sms_order_confirmation') {
    try {
        const result = await client.messages.create({
            body: templateName,
            from: process.env.TWILIO_PHONE_NUMBER,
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