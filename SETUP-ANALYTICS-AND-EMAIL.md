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

`netlify/functions/submission-created.mjs` runs after a submission is stored. It emails the customer through Nodemailer and Gmail SMTP (`smtp.gmail.com`, port 465) only when both of these environment variables are set with **Functions** scope, then the site is redeployed:

| Variable | Purpose |
| --- | --- |
| `GMAIL_USER` | Gmail address used to sign in to SMTP and as the From address |
| `GMAIL_APP_PASSWORD` | Google app password for that Gmail account. This is not the normal Gmail login password. |

Optional:

| Variable | Purpose |
| --- | --- |
| `GMAIL_FROM_NAME` | Friendly From name. Defaults to `Under Pressure`. |
| `GMAIL_REPLY_TO` | Inbox that receives customer replies and photo attachments. Defaults to `Kadenhus@gmail.com`. |

If `GMAIL_USER` or `GMAIL_APP_PASSWORD` is empty, the function logs a skip and returns. It does not throw, and it does not change Netlify's own notification.

Create the app password in the Google Account that will send the mail: Google Account > Security > 2-Step Verification > App passwords. Then set the variables with the Netlify CLI or the UI, not in `netlify.toml`:

```bash
netlify env:set GMAIL_USER "you@gmail.com" --scope functions
netlify env:set GMAIL_APP_PASSWORD "xxxx xxxx xxxx xxxx" --scope functions
netlify env:set GMAIL_FROM_NAME "Under Pressure" --scope functions
netlify env:set GMAIL_REPLY_TO "Kadenhus@gmail.com" --scope functions
```

The confirmation email uses the residential or commercial template, includes a plain-text fallback, and loads the logo from the current Netlify site URL so Gmail can fetch it before the production domain is connected.

Do not put the Gmail address password or app password in git.
