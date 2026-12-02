# Swapmeet

Swapmeet is a skills marketplace: publish a listing for a skill you can teach or want to learn, make a paid or barter offer, and negotiate terms in a persistent conversation.

## What’s here

- React + TypeScript + Vite dashboard with overview, skill discovery, requests, and profile pages
- Demo mode with sample members and interactive offers; demo changes are temporary
- Teach/learn listings with optional asking prices and barter preferences
- Barter and paid offers, counteroffers, explicit acceptance of final terms, and persistent chat messages
- Express + MongoDB/Mongoose API with registration, login, profiles, listing management, discovery, and offer workflows
- JWT authentication and bcrypt password hashing

## Run the frontend

```bash
npm install
npm run dev
```

The frontend opens in demo mode, so you can explore the experience without a database.

## Run the API

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGODB_URI` to your local MongoDB URI or MongoDB Atlas connection string and set a long random `JWT_SECRET`. For Atlas, create a database user, allow your client IP in Network Access, and URL-encode special characters in the password. Keep `server/.env` private; do not commit credentials.
3. Install API dependencies and start the API:

```bash
npm install --prefix server
npm run dev:api
```

The API listens on `http://localhost:4000`. The Vite app uses this URL by default; set `VITE_API_URL` in a root `.env` file to point it elsewhere.

## Start the full app

After installing the root and API dependencies, copy `server/.env.example` to `server/.env`, set MongoDB and JWT values, then run:

```bash
npm start
```

This starts the Vite frontend and Express API together. Stop both with Ctrl+C.

## API routes

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | No | Create an account |
| `POST` | `/api/auth/login` | No | Sign in |
| `GET` | `/api/auth/me` | Yes | Load the current account |
| `PATCH` | `/api/users/me` | Yes | Update profile and skill lists |
| `GET` | `/api/users/matches` | Yes | Browse member profiles |
| `GET` | `/api/listings` | Yes | Browse active listings (excluding your own) |
| `GET` | `/api/listings?scope=mine` | Yes | List your own listings |
| `GET` | `/api/listings?scope=all` | Yes | Load active marketplace listings and all your own listings |
| `POST` | `/api/listings` | Yes | Post a teach or learn listing |
| `PATCH` | `/api/listings/:id` | Yes | Open or close your listing |
| `GET` | `/api/swaps` | Yes | List offers and conversations |
| `POST` | `/api/swaps` | Yes | Offer barter or a paid lesson on a listing |
| `PATCH` | `/api/swaps/:id` | Yes | Accept, reject, or counter an offer |
| `POST` | `/api/swaps/:id/mock-payment` | Yes | Simulate payment for an accepted paid offer |
| `GET` | `/api/swaps/:id/messages` | Yes | Read conversation messages |
| `POST` | `/api/swaps/:id/messages` | Yes | Send a conversation message |

A barter is valid when each person teaches a skill the other wants to learn. Paid lesson offers set an amount and rate (per hour, session, or project). Recipients can accept, decline, or counter; counteroffer terms are preserved in the conversation so both members can follow the negotiation.

Accepted paid offers can use a mock payment action to exercise the checkout flow. It records a simulated receipt in MongoDB; no payment processor is connected and no money is charged. Do not enter real payment details.

Chat updates are fetched periodically while a conversation is open.
