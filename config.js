/*
 * Saffron Palace configuration.
 *
 * Google Login / Register uses Google Identity Services and needs a real
 * OAuth 2.0 Web Client ID from Google Cloud Console:
 *   1. https://console.cloud.google.com/apis/credentials
 *   2. Create credentials -> OAuth client ID -> Web application
 *   3. Add your site origin(s) under "Authorised JavaScript origins"
 *      (for local work: http://localhost:8080 and http://127.0.0.1:8080)
 *   4. Paste the client ID below.
 *
 * Sign-in stays disabled (with a visible notice) until this value is set.
 */
window.SAFFRON_CONFIG = {
  googleClientId: "450749904179-bdb8n2754fc6psculcuqpuogesgp68nb.apps.googleusercontent.com"
};
