// Runs after Netlify stores a form submission. Netlify's own email notification
// to Kadenhus@gmail.com is separate and keeps working when this function does nothing.
//
// Customer confirmation email is sent only when both are set in the Netlify UI
// (scope: Functions), then the site is redeployed:
//   GMAIL_USER          Gmail address used for SMTP auth and the From address
//   GMAIL_APP_PASSWORD  Google app password for that Gmail account
// Optional:
//   GMAIL_FROM_NAME     Friendly From name. Defaults to "Under Pressure".
// See SETUP-ANALYTICS-AND-EMAIL.md.

import nodemailer from "nodemailer";

const HOURS_LINE = "Hours are Monday through Saturday, 8:00 AM to 6:00 PM. Closed Sunday.";
const PHONE_LINE = "We will follow up at this email address. You can also call (404) 216-3444.";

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

function photoList(data) {
  return [data.projectPhotos, data.projectPhoto2, data.projectPhoto3, data.projectPhoto4, data.projectPhoto5].filter(Boolean);
}

function isCustomRequest(formName, data) {
  if (formName === "custom-request") return true;
  if (formName === "quote-request") return false;
  return Boolean(data.serviceRequested || data.description) && !data.services;
}

function confirmationText(formName, data) {
  const custom = isCustomRequest(formName, data);
  const lines = [
    "Thanks for contacting Under Pressure (The Real Under Pressure LLC).",
    "",
    "We received this request:",
  ];
  if (data.fullName) lines.push("Name: " + data.fullName);
  if (data.phone) lines.push("Phone: " + data.phone);
  if (data.email) lines.push("Email: " + data.email);
  lines.push("Property type: " + (data.propertyType || "Not specified"));
  lines.push("City: " + (data.city || "Not specified"));
  if (data.address) lines.push("Address: " + data.address);

  if (!custom) {
    lines.push("Services: " + (data.services || "Not specified"));
    if (data.squareFootage) lines.push("Sizes: " + data.squareFootage);
    if (data.windowScreens) lines.push("Window screens: " + data.windowScreens);
    if (data.notes) lines.push("Notes: " + data.notes);
    if (data.estimatedPriceRange) lines.push("Estimated range: " + data.estimatedPriceRange);
    if (data.estimatedPriceRange && data.estimatedPriceRange !== "Custom estimate") {
      lines.push("A $200 minimum applies to the priced part of the job. This is a ballpark, not a final price.");
    } else {
      lines.push("No calculator range was attached. We will price this from the address and any photos.");
    }
  } else {
    if (data.serviceRequested) lines.push("Service requested: " + data.serviceRequested);
    if (data.description) lines.push("Details: " + data.description);
    lines.push("This is a custom quote request. We will follow up with a price.");
  }

  if (data.commercialProjectType) lines.push("Commercial project type: " + data.commercialProjectType);
  if (data.buildingCount) lines.push("Buildings: " + data.buildingCount);
  const photos = photoList(data);
  if (photos.length) lines.push("Photos: " + photos.join(", "));

  lines.push("");
  lines.push(PHONE_LINE);
  lines.push(HOURS_LINE);
  return lines.join("\n");
}

function gmailFromAddress(user) {
  const fromName = envGet("GMAIL_FROM_NAME") || "Under Pressure";
  return '"' + fromName.replace(/"/g, "") + '" <' + user + ">";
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

async function sendGmail(user, appPassword, to, subject, text) {
  const transporter = createGmailTransport(user, appPassword);
  await transporter.sendMail({
    from: gmailFromAddress(user),
    replyTo: user,
    to,
    subject,
    text,
  });
}

export default {
  async formSubmitted(event) {
    const user = envGet("GMAIL_USER");
    const appPassword = envGet("GMAIL_APP_PASSWORD");
    if (!user || !appPassword) {
      console.log("GMAIL_USER or GMAIL_APP_PASSWORD is unset. Customer confirmation email skipped.");
      return;
    }

    const submission = readSubmission(event);
    const data = submission.data;
    const to = String(data.email || "").trim();
    if (!to || !to.includes("@")) {
      console.warn("Form submission has no customer email. Confirmation skipped.");
      return;
    }

    const formName = submission.formName;
    const subject = isCustomRequest(formName, data)
      ? "We received your Under Pressure request"
      : "Your Under Pressure estimate request";

    await sendGmail(user, appPassword, to, subject, confirmationText(formName, data));
  },
};
