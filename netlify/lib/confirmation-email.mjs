// Customer confirmation email templates. Keep this module free of secrets.
// The website pricing engine is the only source of estimate amounts.

const NAVY = "#1b3a4b";
const SAGE = "#7c9473";
const TEXT = "#334155";
const MUTED = "#64748b";
const LINE = "#e2e8f0";
const PAGE = "#f7f6f3";
const FALLBACK_SITE = "https://kaden123.netlify.app";

const SERVICE_LABELS = {
  "House Washing": "House Washing",
  "Roof Washing": "Roof Washing",
  "Concrete Cleaning": "Concrete & Driveway Cleaning",
  "Deck Staining": "Deck Cleaning & Staining",
  "Window Cleaning": "Window Cleaning",
  "Commercial Building Cleaning": "Commercial Pressure Washing",
  "Pressure Washing": "Patio, Fence & Exterior Surface Cleaning",
};

const RESIDENTIAL_CROSS_SELL = {
  "House Washing": ["Concrete & Driveway Cleaning", "Roof Washing", "Window Cleaning"],
  "Roof Washing": ["House Washing", "Concrete & Driveway Cleaning"],
  "Concrete Cleaning": ["House Washing", "Patio, Fence & Exterior Surface Cleaning"],
  "Deck Staining": ["House Washing", "Patio, Fence & Exterior Surface Cleaning"],
  "Window Cleaning": ["House Washing", "Concrete & Driveway Cleaning"],
  "Pressure Washing": ["Concrete & Driveway Cleaning", "House Washing"],
  "Commercial Building Cleaning": ["Concrete & Driveway Cleaning", "Window Cleaning"],
};

const COMMERCIAL_CROSS_SELL = {
  "Commercial Building Cleaning": ["Concrete & Driveway Cleaning", "Window Cleaning", "recurring exterior maintenance"],
  "Concrete Cleaning": ["Commercial Pressure Washing", "Patio, Fence & Exterior Surface Cleaning"],
  "Window Cleaning": ["Commercial Pressure Washing", "Concrete & Driveway Cleaning"],
  "Pressure Washing": ["Commercial Pressure Washing", "Concrete & Driveway Cleaning"],
  "House Washing": ["Commercial Pressure Washing", "Concrete & Driveway Cleaning"],
  "Roof Washing": ["Commercial Pressure Washing", "Concrete & Driveway Cleaning"],
  "Deck Staining": ["Commercial Pressure Washing", "Concrete & Driveway Cleaning"],
};

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function clean(value) {
  if (value == null) return "";
  const text = String(value).trim();
  if (!text || text === "undefined" || text === "null" || text === "N/A") return "";
  return text;
}

function firstName(fullName) {
  const name = clean(fullName);
  if (!name) return "";
  return name.split(/\s+/)[0];
}

function isCustomRequest(formName, data) {
  if (formName === "custom-request") return true;
  if (formName === "quote-request") return false;
  return Boolean(clean(data.serviceRequested) || clean(data.description)) && !clean(data.services);
}

function isCommercial(data) {
  return clean(data.propertyType).toLowerCase() === "commercial";
}

function photoCount(data) {
  return [data.projectPhotos, data.projectPhoto2, data.projectPhoto3, data.projectPhoto4, data.projectPhoto5]
    .map(clean)
    .filter(Boolean).length;
}

function serviceKeys(data, custom) {
  const raw = custom ? clean(data.serviceRequested) : clean(data.services);
  if (!raw) return [];
  return raw.split(",").map((part) => part.trim()).filter(Boolean);
}

function displayServices(keys) {
  return keys.map((key) => SERVICE_LABELS[key] || key).join(", ");
}

function preliminaryEstimate(data) {
  const value = clean(data.estimatedPriceRange);
  if (!value || /^custom estimate$/i.test(value)) return "";
  if (!/\$\d/.test(value)) return "";
  return value.replace(/\s+-\s+/g, "–");
}

function locationLine(city) {
  const value = clean(city);
  if (!value) return "";
  if (/\bGA\b/i.test(value) || /georgia/i.test(value)) return value;
  return value + ", GA";
}

function siteOrigin(envGet) {
  const raw = clean(envGet("URL")) || clean(envGet("DEPLOY_PRIME_URL")) || FALLBACK_SITE;
  return raw.replace(/\/$/, "");
}

function summaryRows(formName, data) {
  const custom = isCustomRequest(formName, data);
  const rows = [];
  const add = (label, value) => {
    const text = clean(value);
    if (text) rows.push({ label, value: text });
  };

  add("Contact", data.fullName);
  add("Company", data.company || data.companyName);
  add("Property type", data.propertyType);
  add("Location", locationLine(data.city));
  add("Address", data.address);
  add("Services requested", displayServices(serviceKeys(data, custom)));
  add("Property size", data.squareFootage);
  add("Window screens", data.windowScreens);
  add("Commercial project type", data.commercialProjectType);
  add("Buildings", data.buildingCount);
  add(custom ? "Details" : "Notes", custom ? data.description : data.notes);

  const photos = photoCount(data);
  if (photos) add("Photos", photos === 1 ? "1 photo included with this request" : photos + " photos included with this request");

  const estimate = preliminaryEstimate(data);
  if (estimate) add("Preliminary estimate", estimate);
  return rows;
}

function crossSellSuggestions(data, commercial, custom) {
  const keys = serviceKeys(data, custom);
  const selectedLabels = new Set(keys.map((key) => SERVICE_LABELS[key] || key));
  const map = commercial ? COMMERCIAL_CROSS_SELL : RESIDENTIAL_CROSS_SELL;
  const suggestions = [];
  keys.forEach((key) => {
    (map[key] || []).forEach((item) => {
      if (!selectedLabels.has(item) && !suggestions.includes(item)) suggestions.push(item);
    });
  });
  return suggestions.slice(0, 3);
}

function crossSellText(suggestions, commercial) {
  if (!suggestions.length) {
    return commercial
      ? "If the property needs other exterior cleaning or recurring maintenance, reply and we can include that in the proposal."
      : "If there are other areas you would like addressed, reply and let us know. Combining exterior cleaning services can often be more convenient than scheduling separate visits.";
  }
  const list = suggestions.length === 1
    ? suggestions[0]
    : suggestions.slice(0, -1).join(", ") + " and " + suggestions[suggestions.length - 1];
  if (commercial) {
    return "If it would help, we can also look at " + list + " for this property.";
  }
  return "If it would help, we can also include " + list + " while we are at the house.";
}

export function buildConfirmationEmail(formName, data, envGet, replyTo) {
  const commercial = isCommercial(data);
  const custom = isCustomRequest(formName, data);
  const name = firstName(data.fullName);
  const greeting = name ? "Hi " + name + "," : "Hello,";
  const estimate = preliminaryEstimate(data);
  const rows = summaryRows(formName, data);
  const suggestions = crossSellSuggestions(data, commercial, custom);
  const logoUrl = siteOrigin(envGet) + "/images/logo.png";
  const subject = commercial
    ? "Your Commercial Service Request | Under Pressure"
    : "We've Received Your Request | Under Pressure";

  const intro = commercial
    ? [
        "Thank you for considering Under Pressure for your property's exterior cleaning.",
        "We received your request. Our team will review the details and follow up to discuss the property, requested services, and project scope.",
      ]
    : [
        "Thank you for reaching out to Under Pressure. We appreciate the opportunity to help with your home's exterior cleaning.",
        "We received your quote request. Our team will review the details and follow up with you shortly.",
      ];

  const estimateNote = estimate
    ? (commercial
      ? "This is a preliminary estimate, not a final proposal. Final pricing depends on the confirmed scope, site conditions, accessibility, and any additional requirements."
      : "This is a preliminary estimate, not a final quote. Final pricing may vary based on the property's condition, accessibility, and confirmed project scope. A $200 minimum applies to the priced portion of the job.")
    : "";

  const ctaTitle = commercial ? "Help us prepare your proposal" : "Help us prepare your quote";
  const ctaBody = commercial
    ? "If you have photographs, site plans, or notes about building size, concrete areas, access, or scheduling, reply to this email and attach them. That helps us understand the property before we prepare a proposal."
    : "Have a few photos of the areas you'd like cleaned? Reply to this email and attach them. This helps our team understand the project and prepare a more accurate estimate.";
  const crossSell = crossSellText(suggestions, commercial);
  const close = commercial
    ? "You can also call (404) 216-3444 or reply to this email if you would like to discuss the property."
    : "If you have questions, call (404) 216-3444 or reply to this email. We are happy to help.";

  const textLines = [
    greeting,
    "",
    ...intro,
    "",
    commercial ? "Your project details" : "Your service request",
  ];
  rows.forEach((row) => textLines.push(row.label + ": " + row.value));
  if (estimateNote) {
    textLines.push("");
    textLines.push(estimateNote);
  }
  textLines.push("");
  textLines.push(ctaTitle);
  textLines.push(ctaBody);
  textLines.push("");
  textLines.push(crossSell);
  textLines.push("");
  textLines.push(close);
  textLines.push("");
  textLines.push("Under Pressure");
  textLines.push("Professional Exterior Cleaning");
  textLines.push("Serving Metro Atlanta, Georgia");
  textLines.push("(404) 216-3444 | therealpressure.com");
  textLines.push("Monday–Saturday, 8:00 AM–6:00 PM");
  textLines.push("Closed Sunday");

  const summaryHtml = rows.map((row) => (
    "<tr>" +
      "<td style=\"padding:8px 0;border-bottom:1px solid " + LINE + ";width:38%;vertical-align:top;color:" + MUTED + ";font-size:14px;line-height:1.45;\">" + escapeHtml(row.label) + "</td>" +
      "<td style=\"padding:8px 0;border-bottom:1px solid " + LINE + ";vertical-align:top;color:" + NAVY + ";font-size:14px;line-height:1.45;\">" + escapeHtml(row.value) + "</td>" +
    "</tr>"
  )).join("");

  const html = "<!DOCTYPE html>" +
    "<html lang=\"en\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">" +
    "<title>" + escapeHtml(subject) + "</title></head>" +
    "<body style=\"margin:0;padding:0;background:" + PAGE + ";\">" +
    "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background:" + PAGE + ";\">" +
    "<tr><td align=\"center\" style=\"padding:24px 12px;\">" +
    "<table role=\"presentation\" width=\"600\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:100%;max-width:600px;background:#ffffff;border:1px solid " + LINE + ";\">" +
    "<tr><td style=\"padding:28px 28px 18px 28px;border-bottom:1px solid " + LINE + ";\">" +
    "<img src=\"" + escapeHtml(logoUrl) + "\" alt=\"Under Pressure\" width=\"148\" style=\"display:block;width:148px;max-width:148px;height:auto;border:0;\">" +
    "</td></tr>" +
    "<tr><td style=\"padding:28px;\">" +
    "<h1 style=\"margin:0 0 16px 0;color:" + NAVY + ";font-family:Arial,Helvetica,sans-serif;font-size:24px;line-height:1.3;font-weight:700;\">We've Received Your Request!</h1>" +
    "<p style=\"margin:0 0 14px 0;color:" + TEXT + ";font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;\">" + escapeHtml(greeting) + "</p>" +
    intro.map((paragraph) => "<p style=\"margin:0 0 14px 0;color:" + TEXT + ";font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;\">" + escapeHtml(paragraph) + "</p>").join("") +
    "<p style=\"margin:22px 0 8px 0;color:" + NAVY + ";font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.4;font-weight:700;\">" + (commercial ? "Your project details" : "Your service request") + "</p>" +
    "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\">" + summaryHtml + "</table>" +
    (estimateNote ? "<p style=\"margin:14px 0 0 0;color:" + MUTED + ";font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.55;\">" + escapeHtml(estimateNote) + "</p>" : "") +
    "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"margin-top:24px;background:#f8faf8;border:1px solid " + LINE + ";\">" +
    "<tr><td style=\"padding:18px 18px 16px 18px;\">" +
    "<p style=\"margin:0 0 8px 0;color:" + NAVY + ";font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.4;font-weight:700;\">" + escapeHtml(ctaTitle) + "</p>" +
    "<p style=\"margin:0 0 14px 0;color:" + TEXT + ";font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;\">" + escapeHtml(ctaBody) + "</p>" +
    "<a href=\"mailto:" + escapeHtml(replyTo || "Kadenhus@gmail.com") + "?subject=" + encodeURIComponent("Photos for my Under Pressure request") + "\" style=\"display:inline-block;background:" + SAGE + ";color:#ffffff;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.2;padding:12px 16px;border-radius:4px;\">Reply with photos</a>" +
    "</td></tr></table>" +
    "<p style=\"margin:22px 0 0 0;color:" + TEXT + ";font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;\">" + escapeHtml(crossSell) + "</p>" +
    "<p style=\"margin:14px 0 0 0;color:" + TEXT + ";font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;\">" + escapeHtml(close) + "</p>" +
    "</td></tr>" +
    "<tr><td style=\"padding:20px 28px 24px 28px;background:" + NAVY + ";\">" +
    "<p style=\"margin:0 0 4px 0;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.45;\">Under Pressure</p>" +
    "<p style=\"margin:0 0 10px 0;color:#d6e0e6;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;\">Professional exterior cleaning<br>Serving Metro Atlanta, Georgia</p>" +
    "<p style=\"margin:0;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.55;\">" +
    "<a href=\"tel:+14042163444\" style=\"color:#ffffff;text-decoration:none;\">(404) 216-3444</a> · " +
    "<a href=\"https://therealpressure.com\" style=\"color:#ffffff;text-decoration:none;\">therealpressure.com</a><br>" +
    "Monday–Saturday, 8:00 AM–6:00 PM<br>Closed Sunday</p>" +
    "</td></tr>" +
    "</table></td></tr></table></body></html>";

  return {
    subject,
    html,
    text: textLines.join("\n"),
    commercial,
    estimateShown: Boolean(estimate),
    logoUrl,
  };
}
