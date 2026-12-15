# SL Pay

A mobile money wallet made in Sierra Leone. Money comes in and goes out through [Monime](https://monime.io) in Leones (SLE). Schools can collect fees through a payment API or from a terminal.

- **App and website:** [slpay.vercel.app](https://slpay.vercel.app/)
- **Stack:** plain HTML, CSS and JavaScript (installable web app), Supabase (database and server functions), Monime (mobile money), Brevo (email)

## Features

**Wallet**
- Sign up with phone number, email, password and a 4-digit PIN. Forgot PIN and forgot password by emailed code.
- Two account tiers: Tier 1 up to NLe 5,000 at a time, Tier 2 (identity verified) up to NLe 50,000.
- Balance, history, receipts, notifications and spending analytics.

**Moving money**
- Send and request money by phone number, alias or QR code. Saved contacts.
- QR codes: a live camera scanner, a personal code that can ask for a set amount, share or save any code as an image, and a QR code for each school fee request. The scanner only acts on SL Pay codes and warns about any other link, including fake look-alikes of SL Pay. It never opens a link.
- Identity check (KYC): the user sends ID details, an ID photo and a selfie; an admin approves or rejects from the Admin dashboard. Approval raises the limit per payment from NLe 5,000 to NLe 50,000. Photos are kept in a private storage bucket. Needs migration 16.
- Sign-in aliases: every account gets one (first name plus 4 digits) unless the user picks their own. Sign in with phone, email or alias. Needs migration 18.
- Loans: ask for NLe 1 to NLe 40 for 30 days with a flat 5% fee. An admin approves each loan from the Admin dashboard. The user repays from the Loans tile.
- Fingerprint or Face ID (WebAuthn passkeys): optional, turned on in Settings with the PIN. Opens the app and approves payments in place of the PIN. The server checks the phone's signature and gives a one-use approval, so the PIN always still works. Needs migration 14 and the updated `auth` function.
- Add money from Orange Money or Afrimoney, withdraw to mobile money, or send to any mobile money number (the receiver needs no SL Pay account).

**Everyday services**
- Savings goals and Osusu group savings.
- Screens for airtime, data, EDSA, water, DSTV, GovPay and ticket payments. These take the money from the wallet. Connecting each one to a real provider is still to do.

**School fees**
- A school registers in the app, creates API keys and receives fees straight into its wallet. An in-app dashboard shows every API call, fees per student, webhook deliveries and email alerts, and has a test mode with test keys. See [School fees API](#school-fees-api) and [Terminal tool](#terminal-tool).

**Admin and polish**
- Admin dashboard (find and freeze accounts), dark mode, help assistant, invite friends, works offline once installed.

## School fees API

Schools create a fee request for a student, give the parent an 8-character code or a pay link, and learn when it is paid by webhook or by asking the API.

1. In the app: **Settings, School payments**. Register the school (needs a confirmed email) and **Create API key**.
2. Your system creates a fee request:

```
curl -X POST "$BASE/invoices" \
  -H "Authorization: Bearer $SLPAY_KEY" -H "Content-Type: application/json" \
  -d '{"student_id":"STU-0042","student_name":"Aminata Kamara","amount":150000,"description":"Term 1","reference":"TERM1-STU-0042"}'
```

3. The parent opens SL Pay, taps **School fees**, types the code and approves with their PIN. The money goes into the school's wallet.

| Endpoint | What it does |
|---|---|
| `POST /v1/invoices` | Create a fee request (safe to retry with the same `reference`) |
| `GET /v1/invoices` | List, filter by `student_id` and `status` |
| `GET /v1/invoices/{id}` | Check one, for example whether it is paid |
| `POST /v1/invoices/{id}/cancel` | Cancel one that is not paid yet |
| `GET /v1/requests` | Your recent API calls (the request log) |

Amounts are whole cents of Leones: `150000` is NLe 1,500.00. Test keys (`slp_test_`) make test fee requests that move no money. Webhooks are signed with HMAC-SHA256. Full guide with the webhook check and error codes: [docs/school-api.md](docs/school-api.md).

## Terminal tool

`slpay` is a one-file command-line tool for schools. It needs Node.js 18 or newer and nothing else.

```
node cli/slpay.mjs login                       # approve in your browser, no key to copy
node cli/slpay.mjs create --student STU-0042 --name "Aminata Kamara" --amount 1500
node cli/slpay.mjs invoices --status pending   # list fee requests
node cli/slpay.mjs get <id>                    # one fee request
node cli/slpay.mjs cancel <id>                 # cancel an unpaid one
node cli/slpay.mjs requests --watch            # live view of your API calls
node cli/slpay.mjs help                        # everything else
```

Login works like `gh auth login`: the terminal shows a code, you approve it on [`approve.html`](approve.html) with your PIN, and the tool receives its own API key. Details and troubleshooting: [docs/terminal.md](docs/terminal.md).

## How it fits together

```
 Browser / installed app ──► Supabase  rpc "slp"  (wallet actions, row-level security)
        │                    Edge function  auth        (sign-up, codes, Monime, school owner and parent actions)
        │
 School system / terminal ─► Edge function  school-api  (API key, fee requests, request log, terminal login)
                                       │
                                       └─► Postgres (all money logic lives in database functions)

 Monime ◄── deposits, payouts          Brevo ◄── emailed codes
```

All balance changes happen inside database functions in one transaction, so a payment either fully happens or does not. API keys, PINs and login secrets are stored only as hashes.

## Repository layout

```
index.html, approve.html   the app and Home page, and the terminal approval page
about/ personal/ business/ security/ pricing/ help/ download/
                           one folder per website tab, each with its own index.html
                           (security/index.html opens at /security/)
css/  js/  img/  icons/    styles, app code, pictures (js/site.js runs the tab pages)
config.js                  Supabase address and public key
manifest.json, sw.js       installable app and offline cache
cli/slpay.mjs              the terminal tool
supabase/
  migrations/              database, run in order 01 to 11
  functions/auth/          sign-up, codes, Monime, school owner and parent actions
  functions/school-api/    the school API
docs/
  setup.md                 deploying and configuring everything
  school-api.md            school API guide
  terminal.md              terminal tool guide
```

## Running your own copy

Short version: host the root folder, run the migrations in order, deploy the two functions with JWT verification off, and set the secrets. Step by step, with the terminal commands: [docs/setup.md](docs/setup.md).

## Notes

Holding real customer money needs permission from the Bank of Sierra Leone. Keep Monime on a test token until you have it.
Company names and logos belong to their owners. Ask for permission to use them, or remove them.
