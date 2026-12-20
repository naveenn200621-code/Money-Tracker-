# SpendLens: setup guide

SpendLens is an expense tracker for Android and iPhone. It logs every UPI payment
(GPay, PhonePe, Paytm, BHIM) and debit/credit card swipe automatically from your
bank's SMS, sorts it into categories, and shows where your money goes each month.
All data stays on your phone.

## What's in the app

- **Overview**: total for the month, change vs last month, budget bar, insights
  ("You spend the most on Food & Dining: 38%"), category breakdown, UPI vs card
  split, and a 6-month trend.
- **Expenses**: every transaction by day, with search and category filters. Tap one to edit or delete.
- **Bank & UPI**: automatic import (Android) / Shortcut setup (iPhone), plus paste
  SMS or import a bank statement CSV for older months.
- **Settings**: currency, monthly budget, CSV export, sample data.

## 1. Try it in 2 minutes (Expo Go preview)

Everything except automatic SMS reading works in the preview.

1. Install Node.js 20+ on your computer (https://nodejs.org).
2. Install **Expo Go** on your phone (Play Store / App Store).
3. In this folder run:
   ```
   npm install
   npx expo start
   ```
4. Scan the QR code with your phone camera (iPhone) or the Expo Go app (Android).
5. In Settings, tap **Load sample data** to see the charts filled in.

## 2. Android: install the real app with automatic SMS import

1. Create a free account at https://expo.dev.
2. In this folder run:
   ```
   npx eas-cli@latest login
   npx eas-cli@latest build -p android --profile preview
   ```
   This builds an APK in Expo's cloud (about 10–15 minutes) and gives you a download link.
3. Open the link on your phone and install the APK (allow "install unknown apps" when asked).
4. Open SpendLens → **Bank & UPI** → turn on **Automatic import** → Allow SMS access.

From then on, each time you open the app it reads new bank debit SMS and adds them.
On first run it also reads everything from the start of last month.

> Note: Google Play only allows SMS-reading apps in special cases, so this app is
> meant to be installed directly as an APK, not published on the Play Store.

## 3. iPhone: install the app and set up auto-import

Apple doesn't let any app read SMS, so SpendLens uses a Shortcuts automation that
hands each bank SMS to the app the moment it arrives.

**Install the app (pick one):**
- With an Apple Developer account ($99/year): run
  `npx eas-cli@latest build -p ios --profile preview`, register your iPhone when
  asked, and install from the link. Or use `--profile production` and TestFlight.
- Free, with a Mac: `npx expo run:ios --device` with your iPhone plugged in
  (sign in to Xcode with your Apple ID). Free builds must be re-installed every 7 days.

**Set up the automation (one time, about 2 minutes):**
1. Open **Shortcuts** → **Automation** → **+** → **Message**.
2. Message Contains: `Rs` → Next.
3. Choose **Run Immediately**, turn off **Notify When Run**.
4. **New Blank Automation** → add **URL Encode** with input *Shortcut Input → Content*.
5. Add **Text** containing `spendlens://sms?text=` followed by the *URL Encoded Text* variable.
6. Add **Open URLs** → Done.
7. Repeat with Message Contains `INR` (some banks write INR instead of Rs).

SpendLens opens briefly, logs the expense and shows "Added ₹450 · Zomato".
Credits, OTPs, offers and duplicates are ignored automatically.
The same steps are shown inside the app under **Bank & UPI → Set it up**.

## How auto-categorising works

Merchant names are matched against common Indian merchants (Swiggy, Zomato,
Blinkit, Uber, Amazon, Airtel, Netflix, Apollo, IRCTC, MakeMyTrip and many more).
Anything unknown goes to "Other"; tap it to change the category.
Rules live in `src/importers.ts` if you want to add your own.

## Project layout

- `App.tsx`: tabs, add button, toast for auto-imported expenses
- `src/screens/`: Overview, Expenses, Bank & UPI, Settings
- `src/importers.ts`: SMS and bank-statement parsers, auto-categorising
- `src/autoImport.ts`: Android inbox sync and iPhone Shortcut link handling
- `modules/sms-inbox/`: small native Android module that reads the SMS inbox
