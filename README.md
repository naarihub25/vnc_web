# VNUC Web

Next.js frontend for VNUC retail and admin screens.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Admin login API

The `/admin` form posts `{ email, password }` to
`http://3.111.131.51/api/admin/login`. All API requests use
`NEXT_PUBLIC_API_BASE_URL` from `.env`. Set this to the backend origin without
`/api`, since request paths already include `/api`. To use a different backend, update it
and restart the frontend (rebuild for
production):

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://3.111.131.51
NEXT_PUBLIC_SITE_URL=https://your-production-domain.example
# Optional fallback; the Razorpay order API normally returns data.razorpay.keyId.
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_your_public_key
```

`NEXT_PUBLIC_SITE_URL` is used for absolute canonical URLs, Open Graph URLs and
social sharing images. Set it to the public storefront origin without a trailing
slash before creating a production build.

## Category image uploads

The admin category form posts multipart `FormData` with the image in the `file`
field to `/api/categories/image-upload-url` on `NEXT_PUBLIC_API_BASE_URL`,
including session credentials. The browser sets the multipart content type and
boundary automatically. The backend uploads the file to storage and returns
`{ imageUrl }`, either directly or inside `data` in the backend's
`{ flag, data, error }` envelope. The frontend then saves `imageUrl` with the
category. Upload failures display the backend's `error` and prevent category
submission.

AWS credentials and storage upload configuration belong on the backend.

## Razorpay checkout

Online payment uses Razorpay Custom Checkout from the Razorpay-hosted
`v1/razorpay.js` library. The page discovers the payment methods enabled on the
account and renders VnU-owned forms for UPI Collect, cards and netbanking. It
first creates an order with `POST /api/payments/razorpay/orders` and sends
`{ userId, items }`. A successful request must return HTTP `201`, `flag: true`,
the internal order in `data.order`, and `{ keyId, orderId, amount, currency }`
in `data.razorpay`. The returned amount is used directly as the currency subunit
amount sent to Razorpay.

After `createPayment` succeeds, the frontend sends `razorpay_payment_id`,
`razorpay_order_id`, and `razorpay_signature` to
`POST /api/payments/razorpay/verify`. The verification response uses the
existing `{ flag, data, error }` envelope and returns the finalized order with
`data.payment.status: "paid"`. Keep the Razorpay key secret, order creation,
signature verification and payment capture entirely on the backend; only the
public key ID belongs in `NEXT_PUBLIC_RAZORPAY_KEY_ID`.

The frontend runs locally on port 3000 and connects to the configured backend.
The backend must allow the frontend origin through CORS, including credentials.
Login requests include cookies if the backend establishes a cookie session.

A successful `{ flag: true, data: { ... }, token, expiresAt }` admin response stores the returned active
admin profile and server-issued token and opens `/admin/dashboard`. “Remember me” selects local storage;
otherwise the profile uses session storage. Failures display the API's `error`.
Enquiry management and user-management requests send the token as a Bearer header. The server enforces active administrator access, expiry and logout revocation; profile storage alone grants no access.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

This project does not include backend services, API routes, MongoDB models, seed
scripts, or server-side data persistence.

## Guest order tracking

The footer opens `/track-order`. Guests request an email OTP with
`POST /api/orders/tracking/request-OTP`, then submit `{ email, otp, page, limit }`
to `POST /api/orders/by-email`. Verification details and order results stay in
memory and are cleared on navigation/reload. Development OTPs returned by the
API are neither displayed nor auto-filled.

The current backend consumes each OTP after a successful lookup. Pagination
therefore sends a fresh OTP and asks the guest to verify before loading the
requested page (20 orders per page). Order details open from the list without
another lookup. Eligible orders download a PDF from
`GET /api/orders/:id/invoice`.


### Product pricing and optional fields

Admin product forms support IGST (0–100, two decimals), short description (500 characters), and optional selling price (0–1,000,000,000, two decimals). Blank selling price is omitted from POST/PATCH; on edit it preserves an existing saved value rather than clearing it. Zero is a valid selling price. IGST remains metadata only.

Retail displays, cart, and buy-now use `sellingPrice ?? retailPrice`; wholesale continues to use `wholesalePrice`. Discounts compare retail price with the effective retail price. The full description remains in product details alongside the short summary.

The server calculates the authoritative subtotal, CGST, SGST, and total from database products. Checkout uses the saved total, and falls back to subtotal for historical orders. A zero-priced item remains free; the existing online-payment minimum rejects order totals below INR 1, so such orders can use COD.

Run pricing regressions with Node 20:

```bash
node --test test/product-pricing.test.cjs
npx tsc --noEmit --incremental false
```


## Enquiries

The footer Enquiries link opens `/enquiries`, a public submission form only. Product details and order confirmation/tracking link to the same form with the relevant ID prefilled. Order and Product require their respective ID; Complaint needs neither. Unused linked-ID fields are omitted. Contact information is prefilled from available guest checkout data. Submission prevents duplicate in-flight requests and shows API errors (including 404 and 429). Success resets the form and displays: “Your enquiry has been submitted successfully. Our team will contact you.” No automatic email notification is promised or sent.

`/admin/enquiries` provides 20-row pagination, exact-email/type/status filters, details, contact information, linked records, response/history, open-only content editing, permitted status changes and confirmed deletion. Resolving requires a response. Same-status response updates create no timeline entry. On 409, current data is fetched before further changes. Responses and notes are marked customer-visible. No customer list, detail, tracking or edit routes are provided.

Deploy the backend session changes with the frontend and sign in again at `/admin`. Private enquiry APIs and user management require a valid server-issued admin bearer token. Public enquiry POST remains unauthenticated. Use HTTPS for deployment. Other existing API authorization is outside this change.

Verification: `node --test test/enquiries.test.cjs` (Node 20), TypeScript and ESLint. Backend tests exercise submissions, reference validation, transitions, conflicts, sessions, authorization and rate limits.
