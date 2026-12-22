# PantryPop Server – Smart Grocery Marketplace API

Backend API for PantryPop, an online grocery ordering and delivery platform. It serves products, carts, orders, payments, role-based dashboards and the Gemini AI grocery assistant, with Better Auth authentication and role-based authorization for customers, store managers and admins.

## Live URL

- Backend API: https://pantrypop-server.vercel.app
- Frontend: https://pantrypop-client.vercel.app

## Key Features

- Better Auth: email/password, Google social login, forgot/reset password, JWT plugin, role-based access control
- Product management with categories, discounts, stock and multiple images
- Cart and checkout with delivery charge calculation, Cash on Delivery and Stripe payments (PaymentIntent + webhook)
- Order lifecycle: Pending → Processing → Ready for Delivery → Out for Delivery → Delivered / Cancelled
- Admin, store manager and customer dashboard statistics using MongoDB aggregation pipelines
- Admin transaction list with payment-status filtering, store manager activation/deactivation
- AI Grocery Assistant endpoint powered by Google Gemini with catalogue-aware recommendations
- Serverless-ready MongoDB connection handling for Vercel

## Tech Stack

- Node.js, Express 5, TypeScript
- MongoDB with Mongoose
- Better Auth, Stripe, Google Gemini

## NPM Packages Used

- `express`, `cors`, `dotenv`
- `mongoose`, `mongodb`
- `better-auth`
- `stripe`
- `@google/genai`

## Environment Variables

```env
DATABASE_URL=
CLIENT_URL=http://localhost:3000
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
GEMINI_API_KEY=
GEMINI_AI_MODEL=gemini-2.5-flash
RESEND_API_KEY=
EMAIL_FROM=
PORT=8000
```

## Run Locally

```bash
npm install
npm run dev
```

The API runs on http://localhost:8000 with routes under `/api/v1` and auth under `/api/auth`.
