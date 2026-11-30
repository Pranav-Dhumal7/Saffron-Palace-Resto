# Saffron Palace Resto

Classic-themed, static restaurant website (HTML / CSS / vanilla JS) with online cart,
table reservations, Google Login / Register and user profiles.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Home page: hero, story, specialties, menu with Add to Cart, spice journey, gallery, reservation CTA, testimonials, catering, contact |
| `reservation.html` | Dedicated reservation page (30-minute advance rule, validation, confirmation) |
| `profile.html` | Profile view / edit (name, email, mobile number), sign-in and log out |
| `checkout.html` | Cart checkout: preparation time, items, bill (items total, savings, grand total), cancellation policy, order confirmation |
| `orders.html` | My Orders: confirmed order history for the signed-in account |

Shared behaviour lives in `app.js` (cart, Google authentication, profile storage,
reservation validation, order storage, header UI). Page-specific code: `script.js`,
`reservation.js`, `profile.js`, `checkout.js`, `orders.js`.

## Run locally

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open http://127.0.0.1:8080/.

## Enable Google Login / Register

Sign-in uses Google Identity Services and needs a real OAuth 2.0 **Web** Client ID.

1. Open https://console.cloud.google.com/apis/credentials and create an
   *OAuth client ID → Web application*.
2. Under **Authorised JavaScript origins** add every origin the site is served from,
   for example `http://localhost:8080` and `http://127.0.0.1:8080` (plus your live domain).
3. Paste the client ID into `config.js`:

   ```js
   window.SAFFRON_CONFIG = { googleClientId: "YOUR_CLIENT_ID.apps.googleusercontent.com" };
   ```

Until a client ID is set, the sign-in dialog explains that Google Sign-In is not
configured – there is no fake login fallback.

## Data storage

This project has no server, so a signed-in session, the profile (name, email, mobile),
reservation requests and confirmed orders are stored in the browser's `localStorage`,
keyed by the Google account ID. Profile details therefore persist across visits and sign-ins **on the same
browser**. Reservations are not delivered to the restaurant automatically – a backend or
email service would be needed for that.
