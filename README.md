# Money Hisab — plain HTML / CSS / JS + Firebase
No build step. Folder = website.

1. Firebase console → create project → Authentication → enable Email/Password and Google.
2. Create a Firestore database. Publish `firestore.rules` (Firestore → Rules, or `firebase deploy --only firestore:rules`).
3. Project settings → Your apps → Web → copy config into `js/firebase-config.js`.
4. Authentication → Settings → Authorized domains: add your Vercel / hosting domain.
5. Run locally: `npx serve .` (or VS Code Live Server). Do not open index.html by double-click (ES modules need http).
6. Deploy: `firebase deploy --only hosting,firestore:rules`, or push to GitHub and import in Vercel (Framework: Other, no build command, output directory `.`).
7. PWA: served over HTTPS, Chrome shows Install App (Settings page / landing page).

Collections: transactions, accounts, budgets, goals (each doc has userId), settings/{uid}.
Test checklist: register, login, logout, reset email, add/edit/delete transaction (account balance must change), budget warning at 80%/100%, goal add/withdraw, transfer, search/filters/pagination, CSV export, dark mode, currency, mobile width 375px, sign in as a second user and confirm you see none of the first user's data.

## Family sharing
Republish `firestore.rules` after updating (new collections: families, familyMembers, familyTx).
A family's id is its 8-character invite code; anyone signed in who knows the code can read that one family document so they can join. Test the rules in Firebase console → Firestore → Rules → Playground before going live.

## If you see "permission denied"
The database rules are missing or outdated. Firebase Console → Firestore Database → Rules → paste `firestore.rules` → Publish → refresh. Money Hisab shows a banner with a link when this happens.
