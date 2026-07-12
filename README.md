# API Submit Web App

A small web app that submits `email`, `phone`, and `pseudo` to an API endpoint
when you click **Send**, and shows the request/response in a modern console panel.

It is the browser equivalent of this PowerShell snippet:

```powershell
$body = @{
    email = "user@example.keh"
    phone = "0635345383"
    pseudo = "user"
} | ConvertTo-Json

Invoke-RestMethod -Uri "https://gift-capture--wayontop.replit.app/api/submit" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

## Structure

- `public/` — static frontend (`index.html`, `styles.css`, `app.js`)
- `api/submit.js` — Vercel serverless function that proxies the POST to the
  target API (avoids browser CORS issues)
- `vercel.json` — Vercel config

## Local development

```bash
npm install -g vercel
vercel dev
```

Open http://localhost:3000, fill in the fields, and click **Send**.

## Deploy

```bash
vercel --prod
```
