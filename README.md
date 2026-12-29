# MoneyMate website

The landing page for [MoneyMate](https://github.com/Bhaveshbadre22/Money-Mate), an offline, privacy-first personal finance app for India.

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

## Run it locally

```bash
npm run dev
```

Then open http://localhost:5510. Needs Node 22 or newer.

## How the page works

- Every pinned scene is a tall `<section class="scene">` with a sticky `.stage` inside. As you scroll, `js/site.js` works out how far through each scene you are (0 to 1). It writes that to the `--p` CSS variable and runs that scene's handler.
- Scroll stays native: no scroll-jacking and no smooth-scroll library.
- With reduced motion turned on, every scene shows its finished state, and the pinned scenes become ordinary sections.
- Night sections (`data-tone="night"`) switch the page colours as they reach the middle of the screen.

| File | What it holds |
| --- | --- |
| `index.html` | All ten sections and their words |
| `css/site.css` | Layout, colours and every scene's states |
| `js/site.js` | Scroll progress, the island, the chat, card detection and download links |
| `css/menu.css`, `js/menu.js` | The phone-size menu |

## Download links

Open `js/site.js` and fill in `DOWNLOADS` at the top:

```js
const DOWNLOADS = {
  android: 'https://…', // APK or Play Store link
  ios: 'https://…', // App Store or TestFlight link
};
```

While a link is empty, its button reads "soon" and does nothing.

## Deploy on Vercel

Import this repo in Vercel with the **Other** framework preset and no build command. The output directory is the repo root. `vercel.json` sets cache headers: fonts for a year, images for a day, and CSS and JS checked on every visit. When you change CSS or JS, also bump the `?v=` number on their links in `index.html`.

Live at https://money-mate-website.vercel.app. Every push to `main` deploys again. If you add a custom domain, update the `canonical`, `og:url` and `og:image` addresses in `index.html` to match.

## Credits

- Type: Plus Jakarta Sans and Anton, SIL Open Font License (`fonts/OFL.txt`, `fonts/OFL-Anton.txt`).
- 3D emoji: Microsoft Fluent Emoji, MIT (`img/emoji/LICENSE.txt`).
- Designed and developed by Bhavesh Badre.
