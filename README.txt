THE HANGOUT BY RANSARA
======================

BUSINESS SETTINGS
The public contact section, opening hours, social links, map address and footer
are loaded from Firestore at settings/business. The admin editor is available at
index.html#admin. A Firebase project is required before these settings can be
changed and published dynamically. Until Firebase is configured, the website
uses the restaurant details and hours supplied for this project as a local
bootstrap profile; they are prefilled in the admin form but cannot be saved.
Firebase SDK files are loaded only after a Web App config is added.

FIREBASE PROJECT SETUP
1. Create a Firebase project at https://console.firebase.google.com.
2. Register a Web App and copy its Firebase Web App configuration. This client
   configuration is public by design; do not put service-account keys in this
   website.
3. In script.js, replace `const FIREBASE_CONFIG = null;` with the Web App
   configuration object, for example:
     const FIREBASE_CONFIG = {
       apiKey: 'YOUR_WEB_API_KEY',
       authDomain: 'YOUR_PROJECT.firebaseapp.com',
       projectId: 'YOUR_PROJECT_ID',
       storageBucket: 'YOUR_PROJECT.appspot.com',
       messagingSenderId: 'YOUR_SENDER_ID',
       appId: 'YOUR_APP_ID'
     };
4. Enable Email/Password sign-in in Firebase Authentication. Create the
   administrator account hangoutlk@gmail.com and verify its email address.
   The website only authorizes that verified email. Never put an admin
   password or service-account key in source code.
5. Create the Firestore database and enable Firebase Storage.
6. Install/use the Firebase CLI, select your project (`firebase use --add`),
   then deploy the included security rules from this folder:
     firebase deploy --only firestore:rules,storage
   The rules allow public reads of settings/business and allow writes only by
   the verified, allowlisted administrator. Only public image reads are allowed
   for files under business-logos; verified admin uploads are limited to PNG,
   JPEG, or WebP images no larger than 5 MB.
7. Serve the website over HTTP (for example `python -m http.server 8000`) and
   open http://localhost:8000/#admin. Sign in, review the prefilled business
   information and weekly schedule, then choose Save and publish. The site
   updates its public view from Firestore in real time.

BUSINESS PROFILE DEFAULTS
Name: The Hangout by Ransara
Address: No. 136/B, Colombo Road, Kurunegala 60000, Sri Lanka
Phone: +94 37 494 1941
WhatsApp: +94 74 062 0400
Email: hangoutlk@gmail.com
Coordinates: 7.4810983, 80.3597382
Hours use the Asia/Colombo time zone. Admins can update this information,
individual weekday hours, holiday overrides, social profiles, legal URLs and
the business logo through Business Settings.

OTHER PROJECT NOTES
- Menu items and prices remain clearly marked sample estimates. Verify and
  replace them with the current official menu before accepting customer orders.
- No customer testimonials are fabricated or shown. The reviews area invites
  guests to share genuine feedback until approved review content is supplied.
- Reservations, menu management and enquiries in the other dashboard tabs
  remain sample previews; they are not connected to Firestore.
- The privacy policy and terms shown when no external policy URL is configured
  are drafts for review, not legal advice.
- Google Maps, WhatsApp, image lightbox, booking/order UI and the existing
  website assets remain in the separate index.html, style.css and script.js
  files.

IMPORTANT
There is no Firebase project configuration in this repository yet. Dynamic
Firestore reads/writes, authentication, Storage uploads and live end-to-end
verification will work only after completing the setup above.
