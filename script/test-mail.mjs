import nodemailer from "nodemailer";

const t = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
});

await t.sendMail({
  from: `"Sahalak" <${process.env.GMAIL_USER}>`,
  to: "namansahu5542@gmail.com",
  subject: "Sahalak test",
  text: "If you can read this, Gmail SMTP works.",
});
console.log("sent");