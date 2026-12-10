# SL Pay school fees API

Let your school's own system ask parents for fees, and learn the moment they are paid. Prefer a terminal over code? See the [terminal tool](terminal.md). Back to the [project README](../README.md).

1. In the SL Pay app: **Settings → School payments** → register your school (needs a confirmed email, Tier 2).
2. **Create API key.** Copy it when it is shown. It is shown only once. Keep it on your server, never in a web page or app.
3. Your system creates a **fee request** for a student. SL Pay answers with an 8-character **code** and a **pay link**.
4. Give the code or link to the parent. They open SL Pay, tap **School fees**, type the code, check the school, student and amount, and approve with their PIN.
5. The money goes into your school's SL Pay wallet. You get a **webhook**, and you can always ask the API.

Base address (shown in the app too):

    https://iorqovtgrpqfsoramdfo.supabase.co/functions/v1/school-api/v1

Amounts are **whole cents of Leones (SLE)**. NLe 1,500.00 is `150000`. The smallest is `100` (NLe 1) and the largest `5000000` (NLe 50,000).

## Sign every request

    Authorization: Bearer slp_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

(`X-Api-Key: slp_live_...` also works.) Revoke a key in the app at any time and it stops working at once. Keys are stored only as a hash on our side.

## Test mode (sandbox)

Try everything without real money. In the app, **Settings, School payments, Sandbox**, create a **test key**. It starts with `slp_test_` and needs no PIN.

* A test key works like a normal key, but it only sees its own **test** fee requests. Live and test never mix, and the same `reference` can exist in both.
* Test fee requests have `"livemode": false` and no `pay_url`. A parent cannot pay a test code, and no money moves.
* To see your integration react, press **Simulate payment** on a test fee request in the Sandbox tab. Your webhook is sent with `"livemode": false`.
* A test key cannot read the request log (`GET /requests`).

## Create a fee request

`POST /invoices`

    curl -X POST "$BASE/invoices" \
      -H "Authorization: Bearer $SLPAY_KEY" -H "Content-Type: application/json" \
      -d '{
        "student_id": "STU-0042",
        "student_name": "Aminata Kamara",
        "amount": 150000,
        "description": "Term 1 tuition",
        "reference": "TERM1-2027-STU-0042"
      }'

| Field | Required | Notes |
|---|---|---|
| `student_id` | yes | Your own id for the student, up to 40 characters |
| `student_name` | yes | Shown to the parent before they pay |
| `amount` | yes | Whole number of cents, `100` to `5000000` |
| `description` | no | Up to 80 characters |
| `reference` | no | Your own unique id for this fee. Sending the same `reference` again returns the same request instead of making a second one, so retries are safe. Using it for a different student or amount gives `409`. |

Response `201`:

    {
      "id": "6f1c2b9e-...",
      "code": "K7M2QX9P",
      "status": "pending",
      "student_id": "STU-0042",
      "student_name": "Aminata Kamara",
      "amount": 150000,
      "currency": "SLE",
      "livemode": true,
      "description": "Term 1 tuition",
      "reference": "TERM1-2027-STU-0042",
      "created_at": "2027-01-05T09:00:00Z",
      "paid_at": null,
      "pay_url": "https://slpay.vercel.app/#pay=K7M2QX9P"
    }

Print the `code` on the fee slip, or send the `pay_url` by SMS or WhatsApp. The link opens SL Pay with the code filled in.

## Check or list

* `GET /invoices/{id}` one fee request. `status` is `pending`, `paid` or `cancelled`.
* `GET /invoices?student_id=STU-0042&status=paid&limit=20` newest first, up to 100.

## Cancel

`POST /invoices/{id}/cancel` works while the request is `pending`. A paid request cannot be cancelled (`409`).

## Request log

`GET /requests?limit=25&errors=1` (live keys only) returns the most recent calls made with your school's keys, newest first: time, method, path, result code, which key was used (by name, never the key itself) and a short note. `errors=1` keeps only failures. Entries are kept for 30 days. The terminal tool shows this with `node cli/slpay.mjs requests`.

## Webhook

Set the address in **Settings → School payments → Payment alerts**. It must be a public `https://` address. When a parent pays, we `POST` this JSON:

    {
      "event": "invoice.paid",
      "livemode": true,
      "data": { "id": "6f1c2b9e-...", "code": "K7M2QX9P", "status": "paid", "student_id": "STU-0042",
                "student_name": "Aminata Kamara", "amount": 150000, "currency": "SLE",
                "reference": "TERM1-2027-STU-0042", "paid_at": "2027-01-05T10:12:44Z" } }

Answer with any `2xx` status within 5 seconds. We try twice. If both fail, the payment still stands and the app marks the alert as failed. Every attempt is listed under **Settings, School payments, Webhooks** with what went wrong, and you can press **Resend**. **Use `GET /invoices/{id}` as the source of truth**, for example when your server was down.

### Check the signature

Each call carries `X-SLPay-Signature: t=<unix time>,v1=<hex>`. The value is `HMAC-SHA256(secret, t + "." + raw_body)` in hex, where `secret` is the signing secret from the same screen. Reject calls that fail the check, or whose `t` is more than 5 minutes old.

    // Node
    import crypto from "node:crypto";
    function valid(header, rawBody, secret) {
      const t = /t=(\d+)/.exec(header)?.[1], v1 = /v1=([0-9a-f]+)/.exec(header)?.[1];
      if (!t || !v1 || Math.abs(Date.now() / 1000 - t) > 300) return false;
      const want = crypto.createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
      return want.length === v1.length && crypto.timingSafeEqual(Buffer.from(want), Buffer.from(v1));
    }

## Watching your API in the app

**Settings, School payments** has five tabs:

| Tab | What you see |
|---|---|
| Overview | Fees received, API calls today, your keys, webhook address, email alerts |
| Requests | Every API call: time, method, path, result, which key, and a note. Filter to errors. Tap a call for details, and revoke the key it used if you do not recognise it |
| Students | Paid and unpaid per student, a 14-day chart, search |
| Webhooks | Each alert we sent, whether it arrived, and Resend |
| Sandbox | Test keys, test fee requests, Simulate payment |

**Email alerts** (on by default, switch off in Overview): we email the school owner when 10 or more API calls fail within 10 minutes, or when a key is used from an address we have not seen with it in the last 30 days. At most one failure email an hour, and one per new address. Call addresses are kept for 30 days, with the request log.

## Errors

    { "error": { "code": "invalid_request", "message": "amount must be a whole number of cents ..." } }

| Status | Code | Meaning |
|---|---|---|
| 400 | `invalid_json` | The body is not JSON |
| 401 | `unauthorized` | Missing, wrong or revoked key |
| 403 | `forbidden` | A test key tried to read the request log |
| 404 | `not_found` | No such fee request |
| 409 | `conflict` | Reference reused for something different, or the request is already paid |
| 422 | `invalid_request` | A field is missing or out of range |
| 429 | `rate_limited` | More than 120 new fee requests a minute |

## Good to know

* Parents on Tier 1 can pay up to NLe 5,000 at a time; with a confirmed email (Tier 2) up to NLe 50,000.
* There is no fee for parents or schools yet.
* The school's wallet is the owner's SL Pay wallet. Withdraw to mobile money from the app as usual.
