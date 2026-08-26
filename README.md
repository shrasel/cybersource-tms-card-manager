# CyberSource Unified Checkout card-management API

Express and SQLite backend for a frontend that already hosts CyberSource Unified Checkout. It stores only CyberSource TMS tokens and card display data; it never accepts, logs, stores, or sends PAN/CVV.

## Setup

1. Copy `.env.example` to `.env` and provide CyberSource credentials and your exact HTTPS frontend origin(s).
2. Run `npm install`, then `npm start`.
3. Mount the app's existing authentication middleware via `createApp({ authenticate })`. It must set `req.user.studentId` from a verified server-side claim. Do not take it from a header, URL, or body.

## API

All routes require authenticated `req.user.studentId`.

- `GET /api/checkout/session` returns `{ captureContext }`.
- `POST /api/students/cards` accepts only `{ transientToken }` and returns safe card display data.
- `GET /api/students/cards` returns safe display data only.
- `PATCH /api/students/cards/:cardId` accepts expiration and/or a whitelisted `billingAddress`.
- `DELETE /api/students/cards/:cardId` deletes the TMS customer payment instrument before deleting the SQLite row.

The CyberSource API calls are exclusively made through `cybersource-rest-client`: Unified Checkout V1 session generation, `/pts/v2/payments` token creation, and TMS customer-payment-instrument PATCH/DELETE.

## PCI notes

`transientToken` is sent only to the official CyberSource SDK and is never persisted or logged. The API does not expose TMS token IDs. Confirm your CyberSource account configuration, frontend iframe settings, access controls, CSP, logging pipeline, and SAQ-A eligibility with your QSA/acquirer before production.
