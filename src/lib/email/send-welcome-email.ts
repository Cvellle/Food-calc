import {createTransport} from 'nodemailer';

type WelcomeEmail = {
  name: string;
  email: string;
  confirmUrl: string;
};

export async function sendWelcomeEmail({
  name,
  email,
  confirmUrl
}: WelcomeEmail): Promise<void> {
  await createTransport(process.env.SMTP_URL).sendMail({
    from: process.env.EMAIL_FROM,
    to: {name, address: email},
    subject: 'Welcome to Food Calc',
    text: `Hi ${name},

Welcome to Food Calc! Log in with this link to confirm your account:

${confirmUrl}

If you didn't sign up, ignore this email.`
  });
}
