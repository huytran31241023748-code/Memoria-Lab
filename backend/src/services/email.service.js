
const {
  emailConfig,
  validateEmailConfig,
} = require('../config/email');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const EMAIL_TIMEOUT_MS = 15000;

function validateSendEmailInput({ to, subject, text }) {
  if (typeof to !== 'string' || !to.trim()) {
    const error = new Error('Email recipient is required.');
    error.code = 'EMAIL_INVALID_RECIPIENT';
    throw error;
  }

  if (typeof subject !== 'string' || !subject.trim()) {
    const error = new Error('Email subject is required.');
    error.code = 'EMAIL_INVALID_SUBJECT';
    throw error;
  }

  if (typeof text !== 'string' || !text.trim()) {
    const error = new Error('Email text content is required.');
    error.code = 'EMAIL_INVALID_CONTENT';
    throw error;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(to.trim())) {
    const error = new Error('Email recipient format is invalid.');
    error.code = 'EMAIL_INVALID_RECIPIENT';
    throw error;
  }
}

async function sendEmail({ to, subject, text }) {
  validateSendEmailInput({ to, subject, text });
  validateEmailConfig();

  let response;

  try {
    response = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': emailConfig.apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          email: emailConfig.senderEmail,
          name: emailConfig.senderName,
        },
        to: [
          {
            email: to.trim(),
          },
        ],
        subject: subject.trim(),
        textContent: text,
      }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });
  } catch (cause) {
    const error = new Error('Unable to connect to Brevo Email API.');
    error.code = 'EMAIL_SERVICE_UNAVAILABLE';
    error.cause = cause;
    throw error;
  }

  let responseBody;

  try {
    responseBody = await response.json();
  } catch {
    responseBody = {};
  }

  if (!response.ok) {
    const error = new Error(
      `Brevo Email API request failed with status ${response.status}.`
    );

    error.code = 'EMAIL_PROVIDER_ERROR';
    error.status = response.status;

    throw error;
  }

  if (!responseBody.messageId) {
    const error = new Error(
      'Brevo accepted the request but did not return a messageId.'
    );

    error.code = 'EMAIL_PROVIDER_INVALID_RESPONSE';

    throw error;
  }

  return {
    accepted: true,
    messageId: responseBody.messageId,
  };
}

module.exports = {
  sendEmail,
};
