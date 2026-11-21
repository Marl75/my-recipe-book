# Cookbook

A progressive web app that turns the recipe videos you save on Instagram into tidy recipe cards: title, ingredients, steps, times and tags, with a link back to the original video (the video itself is never copied).

Same family as [Routine](https://github.com/Marl75/fitness-coach) and [My Collection](https://github.com/Marl75/mes-livres). Work in progress: see `PLAN.md` for the build plan (in French).

## Status

Step 1 of 6: **demo mode** (no account, 20 invented sample recipes, kept in the browser).

- **Library**: photo grid (or a coloured title card when there's no picture), full-text search without accents, combinable filters (time, diet, course, status, cuisine, season, difficulty)
- **What I have**: type the ingredients in your fridge; recipes missing the fewest come first, with “Missing: …”
- **Recipe card**: servings with recalculated amounts (countable items rounded sensibly), “to check” amounts that Claude couldn't find in the caption (tap to fill in), steps with timers, rating out of 5, status (to complete → ready → tested), “make again”, personal note, Instagram caption, screenshot as the card's picture
- **Cooking mode**: one step per screen in large type, always dark, screen kept on (Screen Wake Lock), timers, checkable ingredients
- **Shopping list**: from one or several recipes; same ingredient and unit merged; a recipe can be removed from the list
- **Add**: an Instagram link and its caption create a card “to complete”; duplicates are detected by the link's code

Coming next: reading the official Instagram export in the browser, Firebase (account, sync, offline), recipe extraction by Claude through a Cloud Function, the Android share target and an iOS Shortcut.

## Stack

- Plain HTML, CSS and JavaScript, no build step; service worker for offline use, web app manifest
- English and French: language follows the browser; `?lang=en` or `?lang=fr` forces it
- Without a Firebase configuration, or with `?demo` in the address, the app opens in demo mode (`js/demo.js`)

## Development

- **Code layout**: `js/core.js` (state, navigation by address, bottom sheet), one file per screen (`library.js`, `recipe.js`, `cook.js`, `shopping.js`, `add.js`), `boot.js` loaded last
- **Run locally**: `python3 -m http.server 8000`, then open http://localhost:8000/?demo
- **Regression test**: open the app with `?demo&smoke`; it goes through every screen and action and shows the result. `node tests/run-smoke.mjs` runs it headless in French and English (also on every push, see `.github/workflows/smoke.yml`)
- **Icons**: `node tools/make-icons.mjs`
- **Branches**: work happens on `dev`; `main` will be the public version
