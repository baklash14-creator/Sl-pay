# SL Pay terminal tool (`slpay`)

Part of [SL Pay](../README.md). The same API is described in the [school API guide](school-api.md).

A small command-line tool for schools (API users). It lets you log in from a terminal window, see your API requests, and create, check and cancel fee requests, without writing any code.

It needs **Node.js 18 or newer** and has no packages to install. It is one file: `cli/slpay.mjs`.

## Quick start

1. Put `slpay.mjs` in a folder, for example `C:\Users\You\slpay` on Windows or `~/slpay` on Mac and Linux.
2. Open a terminal **in that folder**. On Windows PowerShell:
   ```
   cd C:\Users\You\slpay
   ```
3. Check it runs:
   ```
   node slpay.mjs help
   ```
4. Log in:
   ```
   node slpay.mjs login
   ```

If you see `Cannot find module '...slpay.mjs'`, you are in the wrong folder. Run `cd` into the folder that contains the file, or use the full path: `node C:\Users\You\slpay\slpay.mjs help`.

## Logging in

### Browser approval (recommended)

```
node slpay.mjs login
```

1. The terminal prints a code such as `47F2-NBMP` and opens the approval page in your browser (`approve.html` on the SL Pay site).
2. Sign in with the SL Pay account that owns the school, if the page asks.
3. Check that the code on the page matches the code in the terminal, enter your 4-digit PIN and press **Allow**.
4. The terminal prints `Logged in`. It now has its own API key, named `Terminal` with the date. You can see and revoke it in the SL Pay app under Settings, School payments.

Codes expire after 10 minutes. Only press **Allow** if you started the login yourself. If you did not, close the page and the code will expire.

### Paste an API key

```
node slpay.mjs login --key
```

Paste a key you created in the app (it starts with `slp_live_`). The text stays hidden while you type. You can also set the key in the `SLPAY_API_KEY` environment variable instead of logging in.

### Where the key is stored

The key is saved in `.slpay.json` in your home folder (for example `C:\Users\You\.slpay.json`). Keep that file private. Run `node slpay.mjs logout` to delete it. If a computer is lost or shared, revoke the key in the app.

## Commands

| Command | What it does |
|---|---|
| `node slpay.mjs help` | Show the command list. |
| `node slpay.mjs login` | Log in by approving in your browser. |
| `node slpay.mjs login --key` | Log in by pasting an API key. |
| `node slpay.mjs whoami` | Show the key you are using and test the connection. |
| `node slpay.mjs logout` | Delete the saved login from this computer. |
| `node slpay.mjs requests` | Show your recent API requests, newest first. |
| `node slpay.mjs requests --errors` | Only requests that failed. |
| `node slpay.mjs requests --limit 50` | Show more rows (up to 200, default 25). |
| `node slpay.mjs requests --watch` | Keep running and show new requests as they arrive. Stop with Ctrl+C. |
| `node slpay.mjs invoices` | List fee requests. |
| `node slpay.mjs invoices --status paid` | Filter by `pending`, `paid` or `cancelled`. |
| `node slpay.mjs invoices --student STU-0042` | One student's fee requests. |
| `node slpay.mjs invoices --limit 50` | How many to show. |
| `node slpay.mjs create --student STU-0042 --name "Aminata Kamara" --amount 1500` | Create a fee request. The amount is in NLe: `1500` means NLe 1,500.00. Prints the code and pay link. |
| `node slpay.mjs create ... --desc "Term 1" --ref TERM1-STU-0042` | Add a description and your own reference. Using the same reference again returns the same fee request instead of making a second one. |
| `node slpay.mjs get <id>` | Show one fee request in full. |
| `node slpay.mjs cancel <id>` | Cancel a fee request that is not paid yet. |

Other options:

- `--base <url>` uses a different server address (the `SLPAY_API_BASE` environment variable does the same).
- `SLPAY_API_KEY` in the environment is used instead of a saved login.

## Seeing your API requests

`requests` lists every call made with your school's keys: time, method, path, result code, which key was used, and a short note (for example the student and amount, or the reason a call was refused). Keys themselves are never recorded. Entries are kept for 30 days.

Result codes you will see:

| Code | Meaning |
|---|---|
| 200, 201 | It worked. |
| 401 | The key is wrong or was revoked. |
| 404 | No such fee request or path. |
| 409 | Conflict, for example cancelling a fee request that is already paid. |
| 422 | The request was not valid, for example a missing field. |
| 429 | Too many requests. Wait a moment. |

`requests --errors` shows only 400 and above, which is the quickest way to find out why your school system's calls are failing.

## Troubleshooting

| You see | What it means |
|---|---|
| `Cannot find module '...slpay.mjs'` | You are in the wrong folder. `cd` to the folder with the file. |
| `You are not logged in` | Run `node slpay.mjs login`. |
| `SL Pay refused that key` / `401` | The key is wrong or was revoked. Log in again. |
| `Unknown path. Try /v1/invoices.` on login | The server has not been updated with the browser login. See "Setting up the server" below. |
| `Cannot reach SL Pay` | No internet, or a firewall is blocking the connection. |
| Browser page says `Unknown request.` | The `auth` function has not been updated. See below. |
| Browser page says `Register your school ...` | The account you signed in with does not own a school. Register one in the app, or use the right account. |
| `That code is wrong or has expired` | Codes last 10 minutes. Run `login` again. |
| `You have 5 active API keys` | Revoke one in the app, then log in again. |

## Setting up the server (for the SL Pay administrator)

The browser login and the request log need these parts to be deployed once. Everything is in this repository.

1. **Database.** In the Supabase SQL editor of the SL Pay project, run these in order:
   - `supabase/migrations/09_slpay_api_log.sql` (API request log)
   - `supabase/migrations/10_slpay_cli_login.sql` (browser login for the terminal)
2. **`school-api` function.** Deploy `supabase/functions/school-api/index.ts` with JWT verification **off**. It records each request and adds `GET /v1/requests`, `POST /v1/cli/start` and `POST /v1/cli/poll`.
3. **`auth` function.** Deploy `supabase/functions/auth/index.ts`. It adds the `cli_lookup` and `cli_decide` actions used by the approval page. Keep its existing JWT setting.
4. **Website.** Publish `approve.html` in the same folder as `index.html` so it is reachable at `https://<your-site>/approve.html`.
5. **Secret.** Set `SLPAY_SITE` in the Supabase function secrets to your site address with a trailing slash, for example `https://slpay.vercel.app/`. It is used for the approval link and for fee pay links.

Test it:

```
curl -s -X POST https://<project>.supabase.co/functions/v1/school-api/v1/cli/start
```

You should get a reply with `device_code`, `user_code` and `verification_url`.

## How the browser login works

1. The tool calls `POST /v1/cli/start`. The server returns a secret `device_code` (kept only by the tool) and a short `user_code` (shown to you). Only a hash of the secret is stored.
2. The tool opens `approve.html#code=<user_code>`. You sign in, the page shows the school name and code, and you press **Allow** with your PIN.
3. The tool polls `POST /v1/cli/poll` with its secret. When you have allowed it, the server creates a new API key and returns it once. The key is stored only as a hash, like every other key.
4. A wrong PIN counts as a failed attempt, the same as everywhere else in SL Pay. Codes expire after 10 minutes and can be used once.

## Files

| File | Purpose |
|---|---|
| `cli/slpay.mjs` | The terminal tool. |
| `approve.html` | The page where the school owner allows a terminal to connect. |
| `supabase/migrations/09_slpay_api_log.sql` | API request log. |
| `supabase/migrations/10_slpay_cli_login.sql` | Browser login for the terminal. |
| `supabase/functions/school-api/index.ts` | The school API, now with request logging and terminal login routes. |
| `supabase/functions/auth/index.ts` | Sign-in and account actions, now with the terminal approval actions. |
