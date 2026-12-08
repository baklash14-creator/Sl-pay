# SL Pay
A mobile money **demo** for Sierra Leone. No real money moves.

## Features
Combined dashboard (home, services, scan, analytics, settings), request money, data bundles, referral codes,
account tiers, dark mode, help assistant. Website landing page, Create account (name, phone, password, PIN), sign in by phone, email or alias, virtual demo card, reset password, send money, cash out,
airtime, bills, merchant pay, QR pay, savings goals, notifications, history, admin dashboard.

## Run it
- Quickest: open `sl-pay.html` in a browser.
- Installable app: upload the whole folder to an HTTPS host (for example GitHub Pages), open it on a phone and choose "Add to Home screen".
- After editing `css/` or `js/`, run `python3 build.py` to rebuild `sl-pay.html`.

## Try sending money
Create two accounts on the same phone, send from one, then log in to the other.

The first time you open Admin sign in, you create your own admin password (8+ characters). There is no shared default password.

## Limits
Data stays in this browser. Anyone with access to the device can read or change it, and the admin
password is stored only in this browser. Real money needs a secure server and a licence.

## Credits
QR encoder (c) Kazuhiko Arase, MIT. QR reader: jsQR (Apache 2.0), loaded from jsDelivr.
