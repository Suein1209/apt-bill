/**
 * 메일 보내기 — Gmail SMTP + 앱 비밀번호 (nodemailer)
 */
import { createTransport } from 'nodemailer';
import { GMAIL_SMTP } from './constants.ts';
import type { SmtpTarget } from './config.ts';
import type { DailyMail } from './report.ts';

export async function sendMail(target: SmtpTarget, mail: DailyMail): Promise<void> {
  const transport = createTransport({ ...GMAIL_SMTP, auth: { user: target.user, pass: target.appPassword } });
  try {
    await transport.sendMail({ from: target.user, to: target.to, subject: mail.subject, text: mail.text, html: mail.html });
  } finally {
    transport.close();
  }
}
