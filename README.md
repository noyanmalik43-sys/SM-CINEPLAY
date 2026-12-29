# SM CINEPLAY Admin Panel

A React + Vite admin dashboard using Firebase Authentication, Cloud Firestore (Firebase Storage is not required in this free starter).

## Before starting

- Node.js 20.19+ or 22.12+
- A Firebase project
- A GitHub account
- A Vercel account

## 1. Create Firebase project

1. Open https://console.firebase.google.com/ and create a project.
2. Add a Web App and copy its Firebase config.
3. In Authentication > Sign-in method, enable Email/Password.
4. In Authentication > Users, create your own admin email/password user.
5. Open that user's details and copy the **User UID**.
6. Replace `REPLACE_WITH_YOUR_FIREBASE_ADMIN_UID` in both `firestore.rules` and `storage.rules` with that exact UID.
7. In Firestore Database, create a database.
8. Skip Firebase Storage for now. This starter stores poster and banner image URLs in Firestore instead of uploading image files.
9. Publish the rules in `firestore.rules` using the Firebase Console Firestore Rules tab.

## 2. Configure locally

1. Copy `.env.example` to `.env.local`.
2. Fill all values from Firebase Console > Project settings > General > Your apps > SDK setup and configuration.
3. Replace `REPLACE_WITH_YOUR_FIREBASE_ADMIN_UID` in `src/App.jsx` with the same admin UID.
4. Do not commit `.env.local`.

Example:
```
npm install
npm run dev
```
Open the local URL printed by Vite.

## 3. Build test

```
npm run build
```

If this succeeds, Vite creates the `dist` folder.

## 4. GitHub

1. Create a new empty repository named `sm-cineplay-admin`.
2. Upload the project files (do not upload `.env.local` or `node_modules`).
3. Commit to the `main` branch.

## 5. Vercel deployment

1. Sign in at https://vercel.com/ and choose Add New > Project.
2. Import `sm-cineplay-admin` from GitHub.
3. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
4. In Environment Variables, add all six variables from `.env.local` (without the `VITE_` values being changed).
5. Deploy.
6. Add the deployed Vercel domain to Firebase Authentication > Settings > Authorized domains.

## Security notes

- The Firebase web config is intended to be used in browser apps. Firestore and Storage Rules are the security boundary.
- Never place Firebase Admin SDK service-account JSON, private keys, or privileged server credentials in this frontend project.
- The UID must match exactly in the app and the Firestore rules file. If it does not, the admin will be denied.
- This first version manages movie and series catalogue records. Episode/season UI, user management, analytics, and secure backend workflows are later modules.
- Only add video URLs for content you own or are licensed to distribute. Use a proper authorized streaming provider; do not expose private storage or origin credentials in the browser.
