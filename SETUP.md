# Money Tracker: install & setup guide

Money Tracker tracks your monthly spending on Android and iPhone. It logs every UPI
payment (GPay, PhonePe, Paytm, BHIM) and card swipe automatically from your
bank's SMS, sorts each one into a category, and shows where your money goes.
All data stays on your phone. Everything here is free.

## Download

The newest files are always on the releases page:
https://github.com/naveenn200621-code/Money-Tracker-/releases/latest

- `MoneyTracker.apk` for Android
- `MoneyTracker.ipa` for iPhone (install with AltStore, below)

## Android

1. Copy `MoneyTracker.apk` to your phone (or open the download link on the phone).
2. Tap it → allow "Install unknown apps" for your browser/Files app when asked → Install.
3. Open Money Tracker → **Bank & UPI** tab → turn on **Automatic import** → Allow SMS access.

That's it. Every time you open the app it reads new bank debit SMS and adds them.
The first time it also picks up everything since the start of last month.

> **If SMS access is greyed out or says "Restricted setting"** (Android 13 and newer do this for
> apps installed from a file): open phone **Settings → Apps → Money Tracker**, tap the **⋮** menu
> at the top right → **Allow restricted settings**, confirm, then turn on Automatic import again.

> If Play Protect warns about an unknown app, tap **More details → Install anyway**.
> This happens for any app not from the Play Store.

## iPhone (free, using AltStore on your Windows PC)

Apple only allows apps from outside the App Store if they're signed with an Apple ID.
AltStore does this for free with your normal Apple ID.

**One-time setup (about 15 minutes):**
1. On your PC install **iTunes** and **iCloud** from apple.com (not the Microsoft Store versions).
2. Download and install **AltServer for Windows** from https://altstore.io.
3. Plug your iPhone into the PC with a cable, unlock it and tap **Trust**.
4. Click the AltServer icon in the system tray → **Install AltStore** → pick your iPhone → sign in with your Apple ID.
5. On the iPhone: **Settings → General → VPN & Device Management** → trust your Apple ID.
6. Turn on **Developer Mode**: Settings → Privacy & Security → Developer Mode → On (the iPhone restarts).

**Install Money Tracker:**
1. Put `MoneyTracker.ipa` on your iPhone (AirDrop is not on Windows, so save it to iCloud Drive or send it to yourself, then "Save to Files").
2. Open **AltStore** → **My Apps** → **+** → choose `MoneyTracker.ipa`.

**Keep it working:** free Apple IDs make sideloaded apps expire after 7 days.
Keep AltServer running on your PC; when the iPhone and PC are on the same Wi-Fi,
AltStore renews Money Tracker in the background. You can also open AltStore → My Apps → **Refresh All**.
Your data is kept when the app is renewed.

**Turn on automatic import (one time, about 2 minutes):**
iPhone never lets apps read SMS, so a Shortcuts automation hands each bank SMS to Money Tracker.
1. Open **Shortcuts** → **Automation** → **+** → **Message**.
2. Message Contains: `Rs` → Next.
3. Choose **Run Immediately**, turn off **Notify When Run**.
4. **New Blank Automation** → add **URL Encode**, set its input to *Shortcut Input → Content*.
5. Add **Text** with `moneytracker://sms?text=` followed by the *URL Encoded Text* variable.
6. Add **Open URLs** → Done.
7. Repeat with Message Contains `INR` (some banks write INR instead of Rs).

When a bank SMS arrives, Money Tracker opens for a moment, logs it and shows "Added ₹450 · Zomato".
The same steps are inside the app under **Bank & UPI → Set it up**.

## Using the app

- **Overview**: the 3D card shows this month's total (tilt your phone or drag it), a comparison
  with last month, a budget bar, quick stats, insights, a 3D pie of categories, UPI vs card split,
  and a 3D 6-month trend.
- **Expenses**: every transaction by day, with search and category filters. Tap one to edit or delete.
- **Bank & UPI**: automatic import, plus paste SMS or import a bank statement CSV for older months.
- **Settings**: currency, monthly budget, CSV export, sample data, delete all.

Credits (salary, refunds), OTPs, offers, failed payments and duplicates are ignored automatically.
Unknown merchants go to "Other"; tap the expense to change its category.

## Rebuilding the apps

Every push to `main` builds both apps on GitHub Actions (free): open the repository →
**Actions** → latest "Build apps" run → **Artifacts** → download `MoneyTracker-android`
(APK) and `ios-macos-26` (unsigned .ipa for AltStore).

To try changes quickly on a phone: `npm install`, then `npx expo start`, and scan the QR
code with Expo Go (automatic SMS import doesn't work inside Expo Go).

## Project layout

- `App.tsx`: tabs, add button, toast for auto-imported expenses
- `src/screens/`: Overview, Expenses, Bank & UPI, Settings
- `src/components/three/`: 3D tilt card, 3D pie, 3D bars, spinning coin
- `src/importers.ts`: SMS and bank-statement parsers, auto-categorising rules
- `src/autoImport.ts`: Android inbox sync and iPhone Shortcut link handling
- `modules/sms-inbox/`: small native Android module that reads the SMS inbox
