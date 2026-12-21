# Setting up SL Pay

For the person who runs the project. You need a Supabase project, a place to host the website, and optionally Brevo (email codes) and Monime (mobile money).

## 1. The website

The website is plain files (no build step). Put the **repository root** online with any static host.

- **GitHub Pages:** Repository Settings, Pages, Build and deployment: Source "Deploy from a branch", branch `main`, folder `/ (root)`.
- **Vercel or Netlify:** import the repository, no build command, output folder is the root.

To try it on your own computer, run this in the repository folder and open http://localhost:8080:

    python3 -m http.server 8080

`config.js` holds the Supabase address and the public (anon) key. These two values are meant to be public.

## 2. The database

In the Supabase SQL editor, run the files in `supabase/migrations/` **in order, once each**: `01` to `11`.

| Migration | Adds |
|---|---|
| `01`, `02` | Accounts, wallets, transactions and the wallet actions |
| `03` | Emailed codes (confirm email, forgot PIN or password) |
| `04` | Mobile money deposits |
| `05` | Withdrawals |
| `06` | Contacts |
| `07` | Sending to any mobile money number |
| `08` | Schools, API keys and fee requests |
| `09` | The API request log |
| `10` | Terminal login by browser approval |
| `11` | API dashboard: test keys, webhook delivery log, email alerts, student totals |

## 3. The server functions

Two functions live in `supabase/functions/`. Install the [Supabase CLI](https://supabase.com/docs/guides/cli), then from the repository folder:

    supabase login
    supabase functions deploy auth       --project-ref <your-project-ref> --no-verify-jwt
    supabase functions deploy school-api --project-ref <your-project-ref> --no-verify-jwt
    supabase functions deploy whatsapp-webhook --project-ref <your-project-ref> --no-verify-jwt   # only if you use WhatsApp codes

Both are deployed with JWT verification **off** on purpose: `auth` checks the user's token itself, and `school-api` checks the school's API key. You can also paste the files into the dashboard (Edge Functions).

## 4. Secrets

Set them under Supabase, Edge Functions, Secrets, or with the CLI:

    supabase secrets set BREVO_API_KEY=... --project-ref <your-project-ref>

| Secret | Needed for |
|---|---|
| `BREVO_API_KEY` | Emailed codes and school alert emails (both functions use it). Optional `MAIL_FROM` picks the sender. |
| `MONIME_TOKEN`, `MONIME_SPACE_ID` | Mobile money deposits, withdrawals and sends |
| `MONIME_ALLOW_LIVE` | Set to `yes` to allow a live Monime token (see below) |
| `SLPAY_SITE` | Your website address with a trailing slash, for example `https://slpay.vercel.app/`. Used for school pay links and the terminal approval link |
| `MAIL_ASSET_URL` | Optional. Where the email logo and photo are loaded from |

Never put a key or token in this repository.

### Email codes (Brevo, free plan)

1. Create an account at https://www.brevo.com and add and confirm a sender email address (Senders, domains and dedicated IPs, Senders).
2. Create an API key (SMTP & API, API keys).
3. If Brevo blocks unknown IP addresses on your account, turn that off (Security, Authorised IPs).
4. Add the key as the secret `BREVO_API_KEY`.

### Mobile money (Monime)

1. Create an account at https://monime.io and a Space.
2. Create an access token and copy the Space ID (starts with `spc-`). Start with a **test** token (`mon_test_`).
3. Add `MONIME_TOKEN` and `MONIME_SPACE_ID` as secrets.
4. Withdrawals are Monime payouts, so the Monime account needs a funded balance to pay out from.
5. A live token is refused until you also add the secret `MONIME_ALLOW_LIVE` with the value `yes`.

Holding real customer money needs permission from the Bank of Sierra Leone. Get that before switching to a live token. Check the payout request (`withdrawStart` in `supabase/functions/auth/index.ts`) against Monime's documentation with a test token first.

## 5. Make yourself admin

Create your account in the app, then run in the Supabase SQL editor:

    update public.profiles set is_admin = true where phone = 'YOUR 9-DIGIT NUMBER';

Log in again and open Settings, Admin dashboard.

## 6. Check it

    curl -s -X POST https://<project>.supabase.co/functions/v1/school-api/v1/cli/start

You should get JSON with `device_code`, `user_code` and `verification_url`. That confirms the `school-api` function, the migrations and `SLPAY_SITE` are in place.
