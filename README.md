# DROPP Clothings

Mobile-friendly offer spinner with personal, single-use customer links. HTML/CSS/JavaScript pages are hosted on Vercel; Vercel Functions store rewards in Upstash Redis. No custom domain is required. The old browser-only spin flow has been removed.

## One-time setup from a phone

1. Push this version to your GitHub repository connected to Vercel.
2. Open https://console.upstash.com in your phone browser. Create an account and a Redis database on the Free plan. Keep eviction disabled so issued records are not removed to make room for other data. Do not delete or reset the database during the campaign.
3. In the database details, copy the REST URL and REST token (the full-access token, not the read-only token).
4. Open your Vercel project on your phone. Under Settings > Environment Variables, add these variables for Production:

| Name | Value |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | The database REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | The database REST token |
| `ADMIN_PASSWORD` | A strong, private password of at least 16 characters |

5. Redeploy the latest deployment after saving the variables. Use the production `vercel.app` address. Keep secrets in Vercel settings; never put them in GitHub or customer links. Use a separate database for preview deployments if you enable their API access.
6. Open `https://dropp-spinner.vercel.app/admin.html` on your phone. Enter your admin password, tap **Generate Customer Link**, then **Copy Link** or **Share Link**. Bookmark this page for everyday use.

For each new customer, generate a fresh link and send that link only to them. No code changes or deployments are needed for everyday link generation.

Upstash currently offers a free tier with quotas; check https://upstash.com/pricing/redis before setup. If the service is unavailable or its quota is exceeded, the spinner blocks rather than issuing an unrecorded prize. No paid domain or separate web hosting is needed for this architecture. However, Vercel's free Hobby plan is limited to personal/non-commercial use: https://vercel.com/legal/terms . A shop promotion is commercial use, so do not assume Vercel Hobby is an eligible free production plan.

## How the limit works

Each generated link contains an unguessable token. Only the password-protected admin API can issue valid tokens. The database stores a hash of the token and its reward record without a customer name or phone number.

Opening or previewing a link only reads its status. Pressing Spin makes one atomic database transaction that saves the prize before returning it to the browser. Simultaneous requests, retries, app browsers, private tabs, Wi-Fi/mobile data changes, and other devices using the same link return the same saved prize. Records do not expire automatically. Opening a used link shows **ALREADY SPUN** and the saved reward. Bare links without a token cannot spin. Old browser-only rewards cannot be associated with a newly issued link.

This enforces **one spin per issued link**, not one per person: someone with two different issued links gets two spins. A forwarded unused link can be consumed by whoever uses it first. Issue one link per eligible customer. Rewards shown on screen are not a secure redemption check; this version does not track redemption at the shop.

## Local preview and checks

Set the same three environment variables in your shell, then run `npm start` and open http://localhost:3000/admin.html. The preview uses the same API handlers as Vercel and writes to the configured database, so use a separate test database.

Run `npm test` for automated checks and `npm run build` for the static pages. Vercel serves `dist/` and deploys the root `api/` handlers separately. Server secrets and backend code are never copied into `dist/`.

Before sending customer links, verify the deployed application: generate a test link, open it on iPhone and Android, spin once, close the tab, reopen it from WhatsApp and Safari, then open the same link on another device. All should show the same saved prize. Test simultaneous presses on two devices too. A newly generated second link should still allow its own first spin.
