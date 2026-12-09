# SL Pay
A mobile money wallet made in Sierra Leone. Money comes in and goes out through Monime (Leones, SLE).

## Features
Public website (Home, About, Personal, Business, Security, Pricing, Help and contact). Online accounts, send and request money,
airtime, data, bills, merchant and QR pay, savings goals, Osusu group savings, notifications,
history, analytics, dark mode, admin dashboard. Forgot PIN and forgot password by emailed code.

## Put it online (GitHub Pages)
Repository **Settings → Pages → Build and deployment**: Source "Deploy from a branch", Branch `main`, folder `/ (root)`, Save.
After a few minutes the site is at https://baklash14-creator.github.io/Sl-pay/

## Turn on email codes (Brevo, free plan)
1. Create an account at https://www.brevo.com
2. Add and confirm a sender email address (Senders, domains and dedicated IPs → Senders).
3. Create an API key (SMTP & API → API keys).
4. If Brevo blocks unknown IP addresses for your account, turn that off (Security → Authorised IPs).
5. In Supabase, project "SL Pay" → Edge Functions → Secrets: add `BREVO_API_KEY` with the key.
Never put the key in this repository. Optional secret `MAIL_FROM` picks which sender to use.

## Mobile money deposits and withdrawals (Monime)
1. Create an account at https://monime.io and a Space.
2. Create an access token and copy the Space ID (starts with `spc-`). Start with a **test** token (`mon_test_`).
3. In Supabase, project "SL Pay" → Edge Functions → Secrets: add `MONIME_TOKEN` and `MONIME_SPACE_ID`.
4. Withdrawals are Monime payouts, so the Monime account needs a funded balance to pay out from.
5. A live token is refused until you also add the secret `MONIME_ALLOW_LIVE` with the value `yes`.

Holding real customer money needs permission from the Bank of Sierra Leone. Get that before switching to a live token.
Check the withdraw payout request (`withdrawStart` in `supabase/functions/auth/index.ts`) against Monime's docs with a test token first.

## Make yourself admin
Create your account in the app, then run in the Supabase SQL editor:

    update public.profiles set is_admin = true where phone = 'YOUR 9-DIGIT NUMBER';

Log in again and open Settings → Admin dashboard.

## Files
- `index.html`, `css/`, `js/`, `img/` the website and app
- `config.js` the Supabase address and public key
- `supabase/` database setup (run the migrations in order) and the `auth` server function (JWT check off; it checks tokens itself)

## Before sharing widely
Company names and logos belong to their owners. Ask them for permission to use the logos, or remove them.

## Contacts
The Contacts button on Send and Request money opens a list saved on this phone (per account). Add people by hand on any phone,
or import from the phone's contact picker where the browser supports it (Android Chrome only).
Saved numbers (at most 50 at a time) go to the database function `slp_contacts` (migration 06), which returns which ones have an SL Pay account.
