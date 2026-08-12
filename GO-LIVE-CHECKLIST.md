# Club 147 — What YOU need to do to go live

Everything in the code is done and validated. Your Firebase keys (project `tedberry-1`) are already in both files. Five things remain, and all of them need **your account access**, which is why I can't do them for you.

Live preview of the current build: **https://ytjxtk.csb.app** · admin: **/admin.html**

---

## ☐ 1. Create the Firestore database — 2 min · REQUIRED
Without this, nothing saves (login works, bookings don't).

1. Firebase console → your project **tedberry-1** → **Build → Firestore Database**
2. **Create database** → location **asia-south1 (Mumbai)** → **Production mode** → Enable
3. Wait ~30 seconds for it to provision.

*Verified status right now: the database does not exist yet ("Cloud Firestore API has not been used in project tedberry-1").*

## ☐ 2. Publish the security rules — 2 min · REQUIRED
Firestore → **Rules** tab → replace everything with the block below → **Publish**.
Change the email on the `isAdmin()` line to your own first.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null &&
        request.auth.token.email in ['YOUR_EMAIL@gmail.com'];
    }
    match /bookings/{id} {
      allow create: if (request.auth != null &&
                        request.resource.data.uid == request.auth.uid) || isAdmin();
      allow read:   if request.auth != null &&
                    (resource.data.uid == request.auth.uid || isAdmin());
      allow update, delete: if isAdmin();
    }
    match /slots/{id} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if isAdmin();
    }
    match /menu/{id} {
      allow read: if true;
      allow write: if isAdmin();
    }
  }
}
```

Without these rules the site cannot read availability or write bookings.

## ☐ 3. Put your email in admin.html — 1 min · REQUIRED
Open `public/admin.html`, find line ~151:

```js
const ADMIN_EMAILS = ["owner@example.com"];   // ← your email(s), lowercase
```

Replace with your real email — the same one used in the rules above. Add staff emails as extra entries if you want them to have dashboard access:
```js
const ADMIN_EMAILS = ["yourname@gmail.com", "staff@gmail.com"];
```
**Right now the dashboard will lock you out**, because the placeholder email doesn't match yours. (Verified: the gate correctly refuses non-admin accounts.)

## ☐ 4. Deploy, then authorize the domain — 5 min · REQUIRED
1. Deploy: drag the **`public`** folder onto **app.netlify.com/drop** (fastest), or use Firebase Hosting / GitHub Pages — see README-DEPLOY.md.
2. Copy your new URL (e.g. `club147.netlify.app`).
3. Firebase console → **Authentication → Settings → Authorized domains → Add domain** → paste it.

Skip step 3 and login silently fails on the live site. `localhost` and `tedberry-1.firebaseapp.com` are pre-authorized by default.

## ☐ 5. Enable Google sign-in + seed the menu — 3 min · RECOMMENDED
- **Google login:** Authentication → Sign-in method → **Google** → Enable → pick a support email. (Email/password is already enabled — verified working.)
- **Seed the menu:** open your deployed `/admin.html`, sign in, press **"Seed the Bowlman menu into Firestore"**. All 28 items get written once; after that you edit prices and out-of-stock toggles from the dashboard and the website updates live.

---

## Optional, when you're ready
| Want | What's needed |
|---|---|
| Online payment (UPI/cards) | Razorpay account + a Cloud Function to create/verify orders. Bookings currently reserve as "pay at venue". |
| WhatsApp/SMS confirmations | MSG91 or WhatsApp Business API + a Cloud Function trigger on new bookings. |
| Real photos instead of drawings | Replace the `.thumb` SVGs / hero canvas area with `<img src="...">`. Keep the canvas if you want to keep the playable table. |
| Custom domain (club147.in) | Add it in your host's dashboard, point DNS, then add it to Firebase Authorized domains too. |

## Your 5-minute smoke test after going live
1. Open the site — the amber "preview mode" banner must be **gone**.
2. Sign up with a test email → book today's 6 pm slot → you get a `CLB-####` code.
3. Refresh — that slot now shows struck through.
4. Open `/admin.html`, sign in with your admin email → the booking appears → press **Complete** → revenue updates.
5. Toggle any menu item off → refresh the website → the item is gone from the menu.

If step 2 fails with a permissions error, revisit step 2 (rules). If login fails, revisit step 4 (authorized domains).
