const test = require('node:test');
const assert = require('node:assert/strict');
const { getEmailSettings, sendEmail } = require('../services/emailService');

const settings = { provider: 'resend', apiKey: 'mock-key', from: 'MindVault <sender@example.com>' };
const message = { to: 'student@example.com', subject: 'Test', text: 'test' };

test('provider selection preserves SMTP and validates Resend credentials', () => {
    assert.equal(getEmailSettings({ EMAIL_PROVIDER: 'resend' }), null);
    assert.deepEqual(getEmailSettings({ EMAIL_PROVIDER: 'resend', RESEND_API_KEY: settings.apiKey, PASSWORD_RESET_FROM: settings.from }), settings);
    assert.equal(getEmailSettings({ SMTP_HOST: 'smtp.example.com', SMTP_USER: 'user', SMTP_PASS: 'pass' }).provider, 'smtp');
    assert.equal(getEmailSettings({ EMAIL_PROVIDER: 'unknown' }), null);
});

test('Resend sends via HTTPS and reports accepted message ID', async (t) => {
    t.mock.method(global, 'fetch', async (url, options) => {
        assert.equal(url, 'https://api.resend.com/emails');
        assert.equal(options.headers.Authorization, 'Bearer mock-key');
        assert.deepEqual(JSON.parse(options.body), { from: settings.from, to: [message.to], subject: message.subject, text: message.text });
        return new Response(JSON.stringify({ id: 'test-id' }), { status: 200 });
    });
    assert.equal(await sendEmail(settings, message), 'test-id');
});

test('Resend rejection is not treated as successful delivery', async (t) => {
    t.mock.method(global, 'fetch', async () => new Response('{}', { status: 403 }));
    await assert.rejects(sendEmail(settings, message), { status: 403 });
});

const brevoSettings = { provider: 'brevo', apiKey: 'mock-brevo-key', from: 'sender@example.com', fromName: 'MindVault' };

test('Brevo requires an API key and a bare sender email', () => {
    assert.equal(getEmailSettings({ EMAIL_PROVIDER: 'brevo' }), null);
    assert.equal(getEmailSettings({ EMAIL_PROVIDER: 'brevo', BREVO_API_KEY: 'key', BREVO_FROM_EMAIL: 'MindVault <sender@example.com>' }), null);
    assert.deepEqual(getEmailSettings({ EMAIL_PROVIDER: 'brevo', BREVO_API_KEY: brevoSettings.apiKey, BREVO_FROM_EMAIL: brevoSettings.from }), brevoSettings);
});

test('Brevo sends email codes through HTTPS and returns the provider message ID', async (t) => {
    t.mock.method(global, 'fetch', async (url, options) => {
        assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
        assert.equal(options.headers['api-key'], brevoSettings.apiKey);
        assert.equal(options.redirect, 'error');
        assert.deepEqual(JSON.parse(options.body), { sender: { email: brevoSettings.from, name: 'MindVault' }, to: [{ email: message.to }], subject: message.subject, textContent: message.text });
        return new Response(JSON.stringify({ messageId: 'brevo-test-id' }), { status: 201 });
    });
    assert.equal(await sendEmail(brevoSettings, message), 'brevo-test-id');
});

test('Brevo preserves HTML and plain text for legacy password reset messages', async (t) => {
    t.mock.method(global, 'fetch', async (_url, options) => {
        const body = JSON.parse(options.body);
        assert.equal(body.textContent, message.text);
        assert.equal(body.htmlContent, '<p>test</p>');
        return new Response(JSON.stringify({ messageId: 'html-id' }), { status: 201 });
    });
    assert.equal(await sendEmail(brevoSettings, { ...message, html: '<p>test</p>' }), 'html-id');
});

test('Brevo reports a rejected request or missing message ID as failure', async (t) => {
    const mock = t.mock.method(global, 'fetch', async () => new Response('{}', { status: 403 }));
    await assert.rejects(sendEmail(brevoSettings, message), { status: 403 });
    mock.mock.mockImplementation(async () => new Response('{}', { status: 201 }));
    await assert.rejects(sendEmail(brevoSettings, message), { status: 201 });
});
