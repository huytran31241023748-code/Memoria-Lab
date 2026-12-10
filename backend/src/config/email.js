// Yến cấu hình tiện ích gửi email GĐ2; không chứa khóa thật, chưa tạo SMTP client.


const emailConfig = {
  apiKey: process.env.BREVO_API_KEY,
  senderEmail: process.env.BREVO_SENDER_EMAIL,
  senderName: process.env.BREVO_SENDER_NAME || 'Memoria Lab',
};

function validateEmailConfig() {
  const missingFields = [];

  if (!emailConfig.apiKey) {
    missingFields.push('BREVO_API_KEY');
  }

  if (!emailConfig.senderEmail) {
    missingFields.push('BREVO_SENDER_EMAIL');
  }

  if (missingFields.length > 0) {
    const error = new Error(
      `Missing email configuration: ${missingFields.join(', ')}`
    );

    error.code = 'EMAIL_CONFIG_MISSING';
    throw error;
  }
}

module.exports = {
  emailConfig,
  validateEmailConfig,
};
