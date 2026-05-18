import sg from "@sendgrid/mail";
import config from "./email-config";

if (!process.env.SENDGRID_API_KEY) {
  throw new Error("SENDGRID_API_KEY is required");
}

sg.setApiKey(process.env.SENDGRID_API_KEY);

async function sendForgotPassword(email: string, url: string): Promise<void> {
  if (!process.env.MAIL_SENDER_FROM) {
    throw new Error("MAIL_SENDER_FROM is required");
  }

  await sg.sendMultiple({
    to: email,
    from: process.env.MAIL_SENDER_FROM,
    templateId: config.templates.FORGOT_PASSWORD,
    dynamicTemplateData: {
      url,
    },
  });
}

const EmailService = {
  sendForgotPassword,
};

export default EmailService;
