/* Measurement stays off until GA4_MEASUREMENT_ID is a real GA4 id (G-XXXXXXXX).
   Phone clicks and successful quote or custom-request submits then send
   phone_click and generate_lead. An empty id does not load Google's script.
   See SETUP-ANALYTICS-AND-EMAIL.md. */
window.UP_TRACKING = window.UP_TRACKING || {};
window.UP_TRACKING.GA4_MEASUREMENT_ID = "";

(function () {
  var id = String(window.UP_TRACKING.GA4_MEASUREMENT_ID || "").trim();

  function track(name, params) {
    if (!id || typeof window.gtag !== "function") return;
    window.gtag("event", name, params || {});
  }

  if (id) {
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(script);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", id);
  }

  document.addEventListener("click", function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[href^="tel:"]') : null;
    if (!link) return;
    track("phone_click", {
      link_url: link.getAttribute("href") || "",
      page_path: window.location.pathname,
    });
  });

  window.UP_TRACKING.lead = function (params) {
    track("generate_lead", params || {});
  };
})();
