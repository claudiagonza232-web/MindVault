// Shared email transport for password recovery and login verification.
function getEmailSettings(env = process.env) {
    const provider = (env.EMAIL_PROVIDER || 'smtp').trim().toLowerCase();
    if (provider === 'resend') {
        const apiKey = (env.RESEND_API_KEY || '').trim();
        const from = (env.PASSWORD_RESET_FROM || '').trim();
        return apiKey && from ? { provider, apiKey, from } : null;
    }
    if (provider === 'brevo') {
        const apiKey = (env.BREVO_API_KEY || '').trim();
        const from = (env.BREVO_FROM_EMAIL || '').trim();
        const fromName = (env.BREVO_FROM_NAME || 'MindVault').trim() || 'MindVault';
        // Brevo expects a bare verified email address, not a display-name string.
        return apiKey && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(from)
            ? { provider, apiKey, from, fromName } : null;
    }
    if (provider !== 'smtp') return null;
    const host = (env.SMTP_HOST || '').trim();
    const port = Number(env.SMTP_PORT || 587);
    const user = (env.SMTP_USER || '').trim();
    const pass = env.SMTP_PASS || '';
    if (!host || !user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) return null;
    return { provider, host, port, user, pass, from: user };
}

async function sendEmail(settings, { to, subject, text, html }) {
    if (settings.provider === 'resend') {
        // Node 20+ includes fetch. HTTPS avoids the standard SMTP port restriction.
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${settings.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ from: settings.from, to: [to], subject, text, html }),
            signal: AbortSignal.timeout(15000),
            redirect: 'error'
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.id) {
            const error = new Error('Resend did not accept the email.');
            error.status = response.status;
            // Avoid logging response bodies, which may include recipient information.
            throw error;
        }
        return data.id;
    }
    if (settings.provider === 'brevo') {
        const body = {
            sender: { email: settings.from, name: settings.fromName },
            to: [{ email: to }], subject
        };
        if (text) body.textContent = text;
        if (html) body.htmlContent = html;
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: { 'api-key': settings.apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(15000),
            redirect: 'error'
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || typeof data?.messageId !== 'string' || !data.messageId) {
            const error = new Error('Brevo did not accept the email.');
            error.status = response.status;
            // Do not expose response bodies, recipient addresses, or credentials.
            throw error;
        }
        return data.messageId;
    }
    if (settings.provider !== 'smtp') throw new Error('Unsupported email provider.');
    const nodemailer = require('nodemailer');
    const { host, port, user, pass, from } = settings;
    const transporter = nodemailer.createTransport({
        host, port, secure: port === 465, requireTLS: port !== 465,
        auth: { user, pass }, connectionTimeout: 10000,
        greetingTimeout: 10000, socketTimeout: 15000
    });
    const info = await transporter.sendMail({ from, to, subject, text, html });
    if (!info.accepted?.length) throw new Error('SMTP server did not accept the email.');
    return info.messageId;
}

module.exports = { getEmailSettings, sendEmail };
