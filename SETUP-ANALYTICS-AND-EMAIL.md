# Analytics, search consoles, and customer confirmation email

Nothing in this file sends data until the values below are filled in and the site is redeployed. Netlify's existing form notification to `Kadenhus@gmail.com` is configured in the Netlify UI and is not changed by an empty key.

## Google Analytics 4

1. Create a GA4 web stream for `https://therealpressure.com`.
2. Copy the measurement ID (`G-XXXXXXXX`).
3. In `js/tracking.js`, set:

```js
window.UP_TRACKING.GA4_MEASUREMENT_ID = "G-XXXXXXXX";
```

4. Redeploy.

Until that string is non-empty, the file does not load Google's script. After it is set, a click on any `tel:+14042163444` link sends `phone_click`, and a successful quote or custom-request submit sends `generate_lead`. Those events do not include the customer's name, email, or phone.

## Google Search Console and Bing Webmaster Tools

Verification meta tags only need to be on the homepage. In `index.html`, inside `<head>`, uncomment the placeholder and paste the content value from each tool:

```html
<meta name="google-site-verification" content="PASTE_GOOGLE_CODE">
<meta name="msvalidate.01" content="PASTE_BING_CODE">
```

Then, in each tool, submit `https://therealpressure.com/sitemap.xml`. Deploy previews send `X-Robots-Tag: noindex, nofollow` and should not be submitted.

## Customer confirmation email

Netlify already stores `quote-request` and `custom-request` submissions and can email `Kadenhus@gmail.com` from the form notification settings. That path stays in place.

`netlify/functions/submission-created.mjs` runs after a submission is stored. It emails the customer only when both of these environment variables are set with **Functions** scope, then the site is redeployed:

| Variable | Purpose |
| --- | --- |
| `QUOTE_EMAIL_API_KEY` | Resend API key |
| `QUOTE_EMAIL_FROM` | Verified Resend from-address for a domain you control, for example `Under Pressure <quotes@your-verified-domain.com>` |

If `QUOTE_EMAIL_API_KEY` is empty, the function logs a skip and returns. It does not throw, and it does not change Netlify's own notification.

Optional, for a future email list:

| Variable | Purpose |
| --- | --- |
| `QUOTE_EMAIL_LIST_ID` | Resend audience id. When set, the submitter's email is added to that audience. When unset, no list call is made. |

Set them with the Netlify CLI or the UI, not in `netlify.toml`:

```bash
netlify env:set QUOTE_EMAIL_API_KEY "re_..." --context production --scope functions
netlify env:set QUOTE_EMAIL_FROM "Under Pressure <quotes@your-verified-domain.com>" --context production --scope functions
```

The function uses Resend (`https://api.resend.com/emails`). Another provider means editing that one file. Do not put the API key in git.
