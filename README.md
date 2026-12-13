# DROPP Clothings

A centered logo and mobile-friendly offer spinner. No admin, API, database, or dependencies.

Upload `index.php` and the `public` folder to PHP hosting. Relative asset paths also support hosting inside a subdirectory. The PHP entry file contains HTML; reward logic runs in the browser.

For local preview, run `npm start` and open http://localhost:3000. With PHP installed, you can also run `php -S localhost:3000` from this folder.

The first click disables the button and saves the reward in localStorage before animation. Reopening or refreshing in the same browser shows the saved reward and keeps the button disabled. URL parameters do not reset the spin. Supporting browsers use Web Locks to serialize spins across tabs. Each offer has an equal chance.

This remembers the browser, not the physical phone. Clearing site data, private browsing, another browser, or another device can allow another spin. Rewards and redemption are not server verified.
