// Local, manual delivery test. Does not require a user account or MongoDB.
require('dotenv').config();
const { getEmailSettings, sendEmail } = require('../services/emailService');

async function main() {
    const to = (process.env.TEST_EMAIL || '').trim();
    if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(to)) throw new Error('Set TEST_EMAIL to a valid consenting recipient.');
    const settings = getEmailSettings();
    if (!settings) throw new Error('Email provider configuration missing or invalid.');
    console.log('Provider:', settings.provider);
    const id = await sendEmail(settings, {
        to, subject: 'MindVault delivery test',
        text: 'This is a MindVault test email. No account changes were made.'
    });
    console.log('Accepted by provider. Message ID:', id);
    console.log('Check the recipient inbox and provider delivery logs. Acceptance is not proof of delivery.');
}
main().catch(error => {
    console.error('Email test failed:', error.message, 'status:', error.status || '-', 'code:', error.code || error.cause?.code || '-');
    process.exitCode = 1;
});
