# MedPulse API

Express + MongoDB backend for the MedPulse doctor appointment booking site.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env` and fill it in. Required: `MONGO_URI`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `CRYPTO_SECRET` (64 hex characters).
3. `npm run seed` adds 12 sample doctors (`npm run seed -- --reset` starts over).
4. `npm run dev` (or `npm start`). API: `http://localhost:5000/api/v1`.

To get an admin account, put your email in `ADMIN_EMAILS`, then register and sign in with it.

## How booking works
1. Patient picks a doctor, date and slot. Slots are generated from the doctor's weekly working hours and slot length. `POST /appointments` **holds** the slot for `SLOT_HOLD_MINUTES` (default 10).
2. `POST /appointments/:id/pay/order` starts the payment, then `POST /appointments/:id/pay/verify` confirms it. The appointment becomes `confirmed` and an email is sent.
3. A sparse unique index (`slotKey`) makes double booking impossible, even for simultaneous requests. Expired, unpaid holds free the slot automatically.
4. Patients can cancel until `CANCEL_CUTOFF_HOURS` (default 2) before the visit; see "Cancellation and refunds" below.

## Payments (Razorpay)
1. Create keys at dashboard.razorpay.com > Account & Settings > API Keys. Use `rzp_test_...` keys while testing.
2. Put `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env` and restart. The server log shows `Payments: Razorpay (test keys)`.
3. Recommended: add a webhook so a booking is confirmed even if the patient closes the tab right after paying. In Razorpay go to Settings > Webhooks, add `https://YOUR_API_HOST/api/v1/payments/razorpay/webhook`, tick `payment.captured` and `order.paid`, set a secret and put the same value in `RAZORPAY_WEBHOOK_SECRET`.
4. In test mode, pay with card `4111 1111 1111 1111` (any future expiry and CVV) or UPI id `success@razorpay`.

The server creates the order, verifies Razorpay's signature, checks the paid amount against the fee and captures the payment. The browser callback and the webhook can arrive in either order; the booking is confirmed once.

Without keys, development runs a **demo checkout** (no money moves). In production, missing keys mean patients cannot pay.

## Cancellation and refunds
- A patient can cancel up to `CANCEL_CUTOFF_HOURS` (default 2) before the visit.
- `CANCELLATION_FEE_PERCENT` (default 50) of the fee is kept; the rest is refunded through Razorpay to the original payment method (5 to 7 working days).
- Cancelling an unpaid hold costs nothing. If the clinic (admin) cancels, the patient is refunded in full.
- Admin revenue on the dashboard is fees collected minus refunds.

## Emails
Confirmation emails are sent when a payment succeeds, and cancellation emails (with charge and refund amounts) when a paid appointment is cancelled. They use SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`). For Gmail, use an app password. Without SMTP settings in development, emails are printed in the server console. A failed email never blocks a booking; it is logged.

## Main endpoints
| Method | Path | Notes |
| --- | --- | --- |
| GET | `/doctors`, `/doctors/filters`, `/doctors/:id` | search, speciality, city, sort |
| GET | `/doctors/:id/slots?date=YYYY-MM-DD` | slot status: available, booked, past |
| GET | `/doctors/:id/calendar` | open slot count per day |
| POST/PATCH/DELETE | `/doctors` | admin only |
| POST | `/appointments` | hold a slot |
| POST | `/appointments/:id/pay/order`, `/pay/verify` | pay |
| GET | `/appointments/mine`, `/appointments/:id` | patient |
| GET | `/appointments/:id/cancel-preview` | what cancelling would refund |
| POST | `/appointments/:id/cancel` | patient or admin |
| POST | `/payments/razorpay/webhook` | called by Razorpay (signature checked) |
| GET | `/appointments/admin/all`, `/admin/stats` | admin |
| PATCH | `/appointments/admin/:id/status` | admin: completed or cancelled |
| | `/auth/*`, `/users/*` | register with email OTP, login, profile (unchanged) |

Email (OTP and booking confirmations) uses SMTP. Without SMTP settings in development, emails are printed to the server console.
