const nodemailer = require('nodemailer');

let cachedTransporter = null;
let testAccount = null;

async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const rawEmailUser = process.env.EMAIL_USER || process.env.GMAIL_USER || process.env.SMTP_USER || 'altruisticleafjuice@gmail.com';
  const emailUser = rawEmailUser ? rawEmailUser.trim() : '';
  const rawEmailPass = process.env.EMAIL_PASS || process.env.GMAIL_PASS || process.env.SMTP_PASS || 'ojjj nhzt bxkz rika';
  const emailPass = rawEmailPass ? rawEmailPass.replace(/\s+/g, '') : '';
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;

  // 1. Configured SMTP or Gmail
  if (emailUser && emailPass) {
    if (smtpHost) {
      cachedTransporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        family: 4,
        pool: true,
        auth: { user: emailUser, pass: emailPass }
      });
    } else {
      // Direct Gmail SMTP over IPv4 with pooling for sub-second delivery
      cachedTransporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        family: 4, // Force IPv4 to eliminate 60-75s IPv6 timeout on cloud servers
        pool: true, // Keep connection pool warm
        maxConnections: 5,
        maxMessages: 100,
        auth: { user: emailUser, pass: emailPass }
      });
    }
    console.log(`[Email Service] Configured live SMTP transport with user: ${emailUser} (IPv4, Pooled)`);
    return cachedTransporter;
  }

  // 2. Free instant Ethereal Email test account (100% free, zero config required)
  try {
    testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
    console.log(`[Email Service] Zero-config live email preview enabled (Ethereal test mailbox: ${testAccount.user})`);
    return cachedTransporter;
  } catch (err) {
    console.warn('[Email Service] Could not initialize test email account:', err.message);
    return null;
  }
}

async function sendOrderEmail({ to, customerName, orderId, status, message, items = [], totalPrice = null }) {
  if (!to) return null;

  try {
    const senderUser = (process.env.EMAIL_USER || 'altruisticleafjuice@gmail.com').trim();
    const fromAddress = process.env.EMAIL_FROM || `"Troupe 04 Boba" <${senderUser}>`;
    const isOrderPlaced = status === 'In Queue' || status === 'Confirmed' || status === 'Placed';
    const subject = isOrderPlaced
      ? `Troupe 04 Boba: Order Confirmed! Receipt for #${orderId}`
      : `Troupe 04 Boba: Order #${orderId} — ${status || 'Update'}`;

    const itemsHtml = Array.isArray(items) && items.length > 0 ? `
      <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin: 16px 0;">
        <div style="font-size: 13px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">Order Details</div>
        <ul style="margin: 0; padding-left: 18px; color: #1e293b; font-size: 14px; line-height: 1.6;">
          ${items.map(item => `<li><strong>${item.productName || item.name || 'Drink'}</strong>${item.itemTotal ? ` — $${Number(item.itemTotal).toFixed(2)}` : ''}</li>`).join('')}
        </ul>
        ${totalPrice != null ? `
          <div style="margin-top: 10px; padding-top: 8px; border-top: 1px dashed #cbd5e1; font-weight: 700; color: #2e6f5e; font-size: 15px; display: flex; justify-content: space-between;">
            <span>Total Paid:</span>
            <span>$${Number(totalPrice).toFixed(2)}</span>
          </div>
        ` : ''}
      </div>
    ` : '';

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
        <div style="text-align: center; padding-bottom: 16px; border-bottom: 2px solid #2e6f5e;">
          <h1 style="color: #2e6f5e; margin: 0; font-size: 26px;">🧋 Troupe 04 Boba</h1>
          <p style="color: #64748b; margin: 4px 0 0; font-size: 14px;">Order Status &amp; Digital Receipt</p>
        </div>

        <div style="padding: 20px 0;">
          <h2 style="color: #1e293b; font-size: 20px; margin: 0 0 8px;">Order #${orderId} ${isOrderPlaced ? 'Confirmation' : 'Update'}</h2>
          <p style="font-size: 15px; color: #334155; line-height: 1.5; margin: 0 0 16px;">
            Hi ${customerName || 'there'},<br/>
            <strong>${message}</strong>
          </p>

          <div style="background: #f0fdf4; border: 1.5px solid #a7c957; border-radius: 12px; padding: 14px 18px; margin: 16px 0;">
            <div style="font-size: 13px; color: #166534; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Current Status</div>
            <div style="font-size: 22px; font-weight: 800; color: #2e6f5e; margin-top: 4px;">${status}</div>
          </div>

          ${itemsHtml}

          <p style="font-size: 13px; color: #64748b; margin-top: 20px;">
            📍 Counter Pickup: Troupe 04 Boba Front Counter<br/>
            Need help? Reply to this email or speak with our baristas.
          </p>
        </div>

        <div style="text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px; color: #94a3b8; font-size: 12px;">
          Troupe 04 Boba POS · CSCE 331 Fall 2026
        </div>
      </div>
    `;

    // 1. If RESEND_API_KEY is configured, send over HTTPS Port 443 (100% bypasses Render SMTP firewall)
    const resendApiKey = process.env.RESEND_API_KEY;
    if (resendApiKey) {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey.trim()}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM || 'Troupe 04 Boba <onboarding@resend.dev>',
            to: [to],
            subject,
            html: htmlContent
          })
        });
        const data = await response.json();
        if (response.ok && data?.id) {
          console.log(`[Email Service - Resend HTTPS] Instant email sent to ${to}! ID: ${data.id}`);
          return { success: true, messageId: data.id, provider: 'resend' };
        }
        console.warn('[Email Service - Resend Warning]', data);
      } catch (resendErr) {
        console.warn('[Email Service - Resend Failed, falling back to SMTP]', resendErr.message);
      }
    }

    // 2. If BREVO_API_KEY is configured, send over HTTPS Port 443
    const brevoApiKey = process.env.BREVO_API_KEY;
    if (brevoApiKey) {
      try {
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'api-key': brevoApiKey.trim(),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            sender: { name: 'Troupe 04 Boba', email: senderUser },
            to: [{ email: to, name: customerName || 'Boba Lover' }],
            subject,
            htmlContent
          })
        });
        const data = await response.json();
        if (response.ok && data?.messageId) {
          console.log(`[Email Service - Brevo HTTPS] Instant email sent to ${to}! ID: ${data.messageId}`);
          return { success: true, messageId: data.messageId, provider: 'brevo' };
        }
      } catch (brevoErr) {
        console.warn('[Email Service - Brevo Failed]', brevoErr.message);
      }
    }

    // 3. Fallback to direct SMTP (with 5s timeout in case host firewall drops SMTP ports)
    const transporter = await getTransporter();
    if (!transporter) return null;

    const smtpTimeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('SMTP connection timed out (Render free tier firewall drops SMTP ports 465/587)')), 5000)
    );

    const info = await Promise.race([
      transporter.sendMail({
        from: fromAddress,
        to,
        subject,
        text: `${message}\n\nOrder #${orderId} status: ${status}`,
        html: htmlContent
      }),
      smtpTimeout
    ]);

    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`[Email Service] Live Email Preview URL for Order #${orderId}: ${previewUrl}`);
    } else {
      console.log(`[Email Service] Live email successfully sent to ${to}! Message ID: ${info.messageId}`);
    }

    return { success: true, messageId: info.messageId, previewUrl };
  } catch (err) {
    console.error(`[Email Service Error] Failed to send email to ${to}:`, err.message);
    return { success: false, error: err.message };
  }
}

module.exports = { sendOrderEmail };
