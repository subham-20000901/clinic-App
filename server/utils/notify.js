import nodemailer from "nodemailer";
import Notification from "../models/Notification.js";

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
};

export const sendEmail = async ({ to, subject, text, html }) => {
  const tx = getTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || "no-reply@careclinic.local";
  if (!tx) {
    console.log(`[email:skipped] to=${to} subject=${subject}`);
    return { sent: false, skipped: true };
  }
  await tx.sendMail({
    from,
    to,
    subject,
    text,
    html: html || `<p>${String(text || "").replace(/\n/g, "<br/>")}</p>`,
  });
  return { sent: true };
};

export const createNotification = async ({ userId, type = "general", title, message, meta = {}, email }) => {
  const notification = await Notification.create({ userId, type, title, message, meta });
  if (email?.to) {
    try {
      const result = await sendEmail({
        to: email.to,
        subject: email.subject || title,
        text: email.text || message,
        html: email.html,
      });
      if (result.sent) {
        notification.emailSent = true;
        notification.emailSentAt = new Date();
        await notification.save();
      }
    } catch (error) {
      console.error("Email send error:", error.message);
    }
  }
  return notification;
};
