# DROPP Clothings

A centered logo and mobile-friendly offer spinner. No admin, API, database, or dependencies.

Upload `index.html` and the `public` folder to static hosting. Relative asset paths also support hosting inside a subdirectory. Reward logic runs in the browser.

For local preview, run `npm start` and open http://localhost:3000.

For deployment, run `npm run build` to create the static site in `dist/`. Vercel uses the included `vercel.json` to build and serve that folder without a server function. Push these changes to the connected GitHub repository to trigger a new deployment.

The first click disables the button and saves the reward before animation, using localStorage plus a first-party cookie backup. At least one write must be verified before spinning. Existing localStorage rewards from earlier versions are preserved. Returning to the page, restoring it from the back/forward cache, and switching back to its tab rechecks the saved reward and shows ALREADY SPUN. URL parameters do not reset the spin. Supporting browsers use Web Locks to serialize spins across tabs. Each offer has an equal chance.

This remembers the browser on the same origin, not the physical phone or customer. Use one production HTTPS address for all shared links; preview deployment addresses have separate storage. Changing Wi-Fi alone does not change the saved reward. Private browsing, app browsers, another browser, another device, or cleared/expired site data can allow another spin. Safari may expire script-written storage under its privacy policies; a cookie backup does not bypass those policies. Rewards and redemption are not server verified. Strict one-spin enforcement requires a server-side reward record and an identity such as a verified customer account or an issued single-use code. IP addresses are unsuitable as customer identities because people can share a Wi-Fi connection or change networks.
