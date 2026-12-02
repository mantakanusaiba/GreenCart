# GreenCart

A full-stack grocery shopping web app. Customers can browse products by category, manage a cart, save delivery addresses and place orders. A seller dashboard lets the store owner add products, toggle stock and view incoming orders.

## Links

| | |
|---|---|
| **Live demo** | [green-cart-pi-black.vercel.app](https://green-cart-pi-black.vercel.app/) |
| **Backend API** | [greencart-kzhm.onrender.com](https://greencart-kzhm.onrender.com) |


> The backend runs on a free Render instance, so the first request after a period of inactivity can take up to a minute while it wakes up.

## Features

**Customers**
- Register, log in and log out (secure cookie-based sessions)
- Browse all products, filter by category, search by name
- Product detail page with related products
- Cart that is saved to your account and survives refresh and logout
- Save delivery addresses and choose one at checkout
- Place orders with Cash on Delivery (Stripe online payment is built in but optional)
- View your order history

**Seller**
- Separate seller login
- Add products with up to 4 images (uploaded to Cloudinary)
- Mark products in or out of stock
- See all customer orders with address, items, amount and payment status

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, react-hot-toast |
| Backend | Node.js, Express |
| Database | MongoDB (Mongoose) |
| Auth | JWT in httpOnly cookies, bcrypt password hashing |
| Images | Cloudinary (via Multer) |
| Payments | Stripe Checkout (optional) |
| Security | Helmet, CORS, rate limiting on login routes |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## Project structure

```
GreenCart/
├── client/                 # React frontend
│   ├── public/seed-images/ # product images used by the seed script
│   ├── src/
│   │   ├── components/     # Navbar, Login, ProductCard, seller/ ...
│   │   ├── context/        # AppContext (global state + API calls)
│   │   └── pages/          # Home, Cart, MyOrders, seller/ ...
│   └── vercel.json         # proxies /api to the backend
└── server/                 # Express backend
    ├── configs/            # db, cloudinary, multer
    ├── controllers/
    ├── middlewares/        # authUser, authSeller
    ├── models/             # User, Product, Address, Order
    ├── routes/
    ├── seed.js             # fills the database with sample products
    └── server.js
```

## Run it locally

**Prerequisites:** Node.js 18+, a MongoDB instance (local, Docker or Atlas), and a free [Cloudinary](https://cloudinary.com) account for product image uploads.

### 1. Clone

```bash
git clone https://github.com/mantakanusaiba/GreenCart.git
cd GreenCart
```

### 2. Backend

```bash
cd server
npm install
cp .env.example .env     # then fill in the values below
npm run dev              # http://localhost:4000
```

`server/.env`:

| Variable | Description |
|---|---|
| `PORT` | Server port (default `4000`) |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/greencart` |
| `CLIENT_URL` | Frontend URL, e.g. `http://localhost:5173` |
| `JWT_SECRET` | Long random string |
| `SELLER_EMAIL` / `SELLER_PASSWORD` | Seller dashboard login |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Image uploads |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_CURRENCY` | Optional, online payments |
| `TRUST_PROXY` | Optional, number of proxies in front of the server (e.g. `2` behind Vercel + Render) |

### 3. Sample products (optional)

Adds the sample catalogue with the original images:

```bash
cd server
node seed.js
```

### 4. Frontend

```bash
cd client
npm install
npm run dev              # http://localhost:5173
```

`client/.env`:
```
VITE_CURRENCY = 'Tk '
VITE_BACKEND_URL =
```
`VITE_BACKEND_URL` stays empty because Vite proxies `/api` to `http://localhost:4000` (see `vite.config.js`), which keeps cookies on a single origin.

Then open http://localhost:5173. The seller dashboard is at `/seller`.

## API overview

| Method | Route | Access |
|---|---|---|
| POST | `/api/user/register`, `/api/user/login` | public |
| GET | `/api/user/is-auth`, `/api/user/logout` | user |
| POST | `/api/seller/login` | public |
| GET | `/api/product/list`, `/api/product/id` | public |
| POST | `/api/product/add`, `/api/product/stock` | seller |
| POST | `/api/cart/update` | user |
| POST/GET | `/api/address/add`, `/api/address/get` | user |
| POST | `/api/order/cod`, `/api/order/stripe` | user |
| GET | `/api/order/user` | user |
| GET | `/api/order/seller` | seller |

Order totals are always calculated on the server from database prices (plus 2% tax), never from values sent by the browser.

## Deployment

- **Database:** MongoDB Atlas 
- **Backend:** Render web service, root directory `server`, build `npm install`, start `node server.js`
- **Frontend:** Vercel project, root directory `client`, Vite preset. `client/vercel.json` rewrites `/api/*` to the Render backend so the browser only talks to one domain.

