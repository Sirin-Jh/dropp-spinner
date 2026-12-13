# DROPP Clothings

A centered logo and mobile-friendly offer spinner. No admin, API, database, or dependencies.

Upload `index.html` and the `public` folder to static hosting. Relative asset paths also support hosting inside a subdirectory. Reward logic runs in the browser.

For local preview, run `npm start` and open http://localhost:3000.

For deployment, run `npm run build` to create the static site in `dist/`. Vercel uses the included `vercel.json` to build and serve that folder without a server function. Push these changes to the connected GitHub repository to trigger a new deployment.

The first click disables the button and saves the reward in localStorage before animation. Reopening or refreshing in the same browser shows the saved reward and keeps the button disabled. URL parameters do not reset the spin. Supporting browsers use Web Locks to serialize spins across tabs. Each offer has an equal chance.

This remembers the browser, not the physical phone. Clearing site data, private browsing, another browser, or another device can allow another spin. Rewards and redemption are not server verified.
