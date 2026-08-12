# Rack & Reset Gaming

Online booking site for **Rack & Reset Gaming** — snooker, pool, PlayStation, and Bowlman kitchen in Sector 86, Faridabad.

**Live:** [https://tedberry-1.web.app](https://tedberry-1.web.app) · **Admin:** [https://tedberry-1.web.app/admin](https://tedberry-1.web.app/admin)

## Venue

| | |
|---|---|
| **Name** | Rack & Reset Gaming |
| **Address** | Shop No 2, First Floor, Sai Dham Marg, Tigaon Road, near IMT College, Sector 86, Faridabad, Haryana 121007 |
| **Phone** | [+91 78383 29347](tel:+917838329347) |
| **Hours** | 10:00 AM – 2:00 AM, seven days a week |
| **Happy hours** | Mon–Fri, 12–4 pm (20% off table time) |

### Facilities

- Professional snooker & billiard tables
- PlayStation console stations
- Bowlman in-house food & beverages
- Free Wi-Fi and table service

## Stack

- Static site (`public/index.html`, `public/admin.html`)
- Firebase Auth + Cloud Firestore (`tedberry-1`)
- Firebase Hosting

## Project layout

```
├── public/           # Hosted assets (site + admin + SEO files)
├── firestore.rules   # Security rules
├── firebase.json     # Hosting + Firestore config
├── scripts/          # One-off setup helpers
└── .github/workflows # Optional GitHub Pages deploy
```

## Local preview

```bash
npx serve public
```

## Deploy (Firebase Hosting)

```bash
npm i -g firebase-tools
firebase login
firebase deploy --only hosting --project tedberry-1
```

Deploy rules:

```bash
firebase deploy --only firestore:rules --project tedberry-1
```

## SEO

- Title / description / Open Graph / Twitter cards
- JSON-LD `EntertainmentBusiness` with address, phone, hours
- `robots.txt` + `sitemap.xml`
- Canonical URL → https://tedberry-1.web.app/

## License

Private — all rights reserved for Rack & Reset Gaming.
