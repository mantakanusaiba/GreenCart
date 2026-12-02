# GreenCart Server

Express + MongoDB (Mongoose) API for the GreenCart frontend.

## Setup
```bash
cd server
npm install
cp .env.example .env     # fill in values
npm run dev              # http://localhost:4000
```

You need: a MongoDB URI, a Cloudinary account (product images), and optionally Stripe (online payment).

## API

Auth uses **httpOnly cookies** (`token` for users, `sellerToken` for the seller), so the frontend must send
`withCredentials: true`.

| Method | Route | Auth | Body / Query |
|---|---|---|---|
| POST | `/api/user/register` | – | `{name, email, password}` |
| POST | `/api/user/login` | – | `{email, password}` |
| GET  | `/api/user/is-auth` | user | returns `user` incl. saved `cartItems` |
| GET  | `/api/user/logout` | – | |
| POST | `/api/seller/login` | – | `{email, password}` (checked against `.env`) |
| GET  | `/api/seller/is-auth` | seller | |
| GET  | `/api/seller/logout` | – | |
| GET  | `/api/product/list` | – | |
| GET  | `/api/product/id?id=` | – | |
| POST | `/api/product/add` | seller | multipart: `images` (≤4 files) + `productData` (JSON string) |
| POST | `/api/product/stock` | seller | `{id, inStock}` |
| POST | `/api/cart/update` | user | `{cartItems: {productId: qty}}` |
| POST | `/api/address/add` | user | `{address: {...}}` |
| GET  | `/api/address/get` | user | |
| POST | `/api/order/cod` | user | `{items: [{product, quantity}], address}` |
| POST | `/api/order/stripe` | user | same body, returns `{url}` to redirect to |
| GET  | `/api/order/user` | user | |
| GET  | `/api/order/seller` | seller | |
| POST | `/api/order/status` | seller | `{orderId, status}` (extra; UI doesn't use it yet) |
| POST | `/stripe` | Stripe | webhook (raw body) |

All responses are `{ success: boolean, message?, ...data }`.

## Design notes
- **Prices are never trusted from the client.** Orders send only product ids + quantities; the server reads
  `offerPrice` from the DB and adds the 2% tax (same as `Cart.jsx`).
- `userId` always comes from the JWT, never from the request body.
- Online orders only appear in order lists once the Stripe webhook marks them paid.

## Stripe webhook (local)
```bash
stripe listen --forward-to localhost:4000/stripe
```
Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`. Events needed:
`checkout.session.completed`, `checkout.session.expired`.
