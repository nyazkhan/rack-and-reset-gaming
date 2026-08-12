# Rack & Reset Gaming

Online booking + operations stack for **Rack & Reset Gaming** — snooker, pool, PlayStation, Atmosphere lounge, and Bowlman kitchen in Sector 86, Faridabad.

**Live:** [https://tedberry-1.web.app](https://tedberry-1.web.app)  
**Admin:** [https://tedberry-1.web.app/admin](https://tedberry-1.web.app/admin)  
**Kitchen (Phase 0 gate):** [https://tedberry-1.web.app/kitchen](https://tedberry-1.web.app/kitchen)

## Venue

| | |
|---|---|
| **Name** | Rack & Reset Gaming |
| **Address** | Shop No 2, First Floor, Sai Dham Marg, Tigaon Road, near IMT College, Sector 86, Faridabad, Haryana 121007 |
| **Phone** | [+91 78383 29347](tel:+917838329347) |
| **Hours** | 10:00 AM – 2:00 AM, seven days a week |

## Build status (Full Build Plan v1.0)

| Phase | Status |
|---|---|
| **0 Foundations** — rules, indexes, roles, `club147.js`, kitchen gate | Done |
| **1 Resources + pricing as data** | Next |
| **2 Orders collection** | Pending |
| **3 Kitchen KOT screen** | Pending |
| **4 Customer dashboard** | Pending |
| **5 Admin bookings + analytics** | Pending |
| **6 Customers tab** | Pending |
| **7 Payments + notifications** | Optional |
| **8 Polish** | Later |

## Stack

- Static hosting (`public/`)
- Firebase Auth + Cloud Firestore (`tedberry-1`)
- Shared helpers: `public/club147.js`

## Deploy

```bash
firebase deploy --only hosting,firestore --project tedberry-1
```

## License

Private — all rights reserved for Rack & Reset Gaming.
