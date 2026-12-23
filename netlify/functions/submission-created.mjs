// Runs after Netlify stores a form submission. Netlify's own email notification
// to Kadenhus@gmail.com is separate and keeps working when this function does nothing.
//
// Customer confirmation email is sent only when both are set in the Netlify UI
// (scope: Functions), then the site is redeployed:
//   GMAIL_USER          Gmail address used for SMTP auth and the From address
//   GMAIL_APP_PASSWORD  Google app password for that Gmail account
// Optional:
//   GMAIL_FROM_NAME     Friendly From name. Defaults to "Under Pressure".
//   GMAIL_REPLY_TO      Inbox that receives customer replies. Defaults to Kadenhus@gmail.com.
// See SETUP-ANALYTICS-AND-EMAIL.md.

import nodemailer from "nodemailer";
import { buildConfirmationEmail } from "../lib/confirmation-email.mjs";

function envGet(name) {
  if (typeof Netlify !== "undefined" && Netlify.env && typeof Netlify.env.get === "function") {
    const value = String(Netlify.env.get(name) || "").trim();
    if (value) return value;
  }
  if (typeof process !== "undefined" && process.env && process.env[name]) {
    return String(process.env[name] || "").trim();
  }
  return "";
}

function readSubmission(event) {
  if (event && event.data && typeof event.data === "object") {
    return {
      formName: String(event.formName || event.name || event.form_name || ""),
      data: event.data,
    };
  }
  const payload = event && event.payload;
  if (payload && payload.data && typeof payload.data === "object") {
    return {
      formName: String(payload.form_name || payload.formName || ""),
      data: payload.data,
    };
  }
  return { formName: "", data: {} };
}

function gmailFromAddress(user) {
  const fromName = envGet("GMAIL_FROM_NAME") || "Under Pressure";
  return '"' + fromName.replace(/"/g, "") + '" <' + user + ">";
}

function replyToAddress() {
  return envGet("GMAIL_REPLY_TO") || "Kadenhus@gmail.com";
}

function logDelivery(fields) {
  console.log(JSON.stringify({
    event: "confirmation_email",
    ...fields,
  }));
}

export function createGmailTransport(user, appPassword) {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user,
      pass: appPassword.replace(/\s+/g, ""),
    },
  });
}

async function sendGmail(user, appPassword, to, message) {
  const transporter = createGmailTransport(user, appPassword);
  await transporter.sendMail({
    from: gmailFromAddress(user),
    replyTo: replyToAddress(),
    to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
}

export default {
  async formSubmitted(event) {
    const user = envGet("GMAIL_USER");
    const appPassword = envGet("GMAIL_APP_PASSWORD");
    const submission = readSubmission(event);
    const formName = submission.formName || "unknown";
    const propertyType = String(submission.data.propertyType || "").trim() || "unspecified";

    if (!user || !appPassword) {
      logDelivery({
        status: "skipped",
        reason: "missing_gmail_credentials",
        formName,
        propertyType,
      });
      return;
    }

    const data = submission.data;
    const to = String(data.email || "").trim();
    if (!to || !to.includes("@")) {
      logDelivery({
        status: "skipped",
        reason: "missing_customer_email",
        formName,
        propertyType,
      });
      return;
    }

    const message = buildConfirmationEmail(formName, data, envGet, replyToAddress());
    try {
      await sendGmail(user, appPassword, to, message);
      logDelivery({
        status: "sent",
        formName,
        propertyType,
        variation: message.commercial ? "commercial" : "residential",
        estimateShown: message.estimateShown,
      });
    } catch (error) {
      logDelivery({
        status: "failed",
        formName,
        propertyType,
        variation: message.commercial ? "commercial" : "residential",
        error: error && error.message ? String(error.message).slice(0, 180) : "send_failed",
      });
      throw error;
    }
  },
};
