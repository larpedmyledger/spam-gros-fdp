# Verdex — Crypto Exchange Landing Page

An original, modern crypto-exchange landing page with a working **live swap
calculator**. Subtle black-and-green theme. Static site (no build step),
deployed on Vercel.

## Features

- Hero with a quick-swap card
- Full exchange calculator with live market rates and a transparent flat 0.5% fee
- How-it-works, feature grid, FAQ, and CTA sections
- Live USD pricing via the public CoinGecko API, with an offline fallback so the
  calculator always works
- Fully responsive

> This is a design/demo project. It does **not** move real funds and is not a
> live financial service.

## Structure

- `public/index.html` — markup
- `public/styles.css` — theme and layout
- `public/app.js` — swap calculator logic + live price fetching
- `vercel.json` — Vercel config

## Local development

```bash
npm install -g vercel
vercel dev
```

Then open http://localhost:3000.

## Deploy

```bash
vercel --prod
```
