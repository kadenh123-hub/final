// Runs after Netlify stores a form submission. Netlify's own email notification
// to Kadenhus@gmail.com is separate and keeps working when this function does nothing.
//
// Customer confirmation email is sent only when both are set in the Netlify UI
// (scope: Functions), then the site is redeployed:
//   QUOTE_EMAIL_API_KEY  Resend API key
//   QUOTE_EMAIL_FROM     verified from-address, e.g. Under Pressure <quotes@example.com>
// Optional:
//   QUOTE_EMAIL_LIST_ID  Resend audience id. When set, the submitter is added
//                        to that audience for a future email list. When unset,
//                        no list call is made.
// See SETUP-ANALYTICS-AND-EMAIL.md.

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

async function sendResendEmail(apiKey, from, to, subject, text) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error("Resend email failed (" + response.status + "): " + body.slice(0, 300));
  }
}

async function addToList(apiKey, listId, email) {
  const response = await fetch("https://api.resend.com/audiences/" + encodeURIComponent(listId) + "/contacts", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, unsubscribed: false }),
  });
  if (!response.ok) {
    const body = await response.text();
    console.warn("Resend list add failed (" + response.status + "): " + body.slice(0, 300));
  }
}

export default {
  async formSubmitted(event) {
    const apiKey = envGet("QUOTE_EMAIL_API_KEY");
    if (!apiKey) {
      console.log("QUOTE_EMAIL_API_KEY is unset. Customer confirmation email skipped.");
      return;
    }
    const from = envGet("QUOTE_EMAIL_FROM");
    if (!from) {
      console.warn("QUOTE_EMAIL_FROM is unset. Customer confirmation email skipped.");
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

    await sendResendEmail(apiKey, from, to, subject, confirmationText(formName, data));

    const listId = envGet("QUOTE_EMAIL_LIST_ID");
    if (listId) await addToList(apiKey, listId, to);
  },
};
