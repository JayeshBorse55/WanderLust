# Wanderlust

An Airbnb-style stay listing app. Browse stays, search and filter by category, view them on a map, and (when logged in) create/edit listings and leave reviews.

**Stack:** Node.js, Express, MongoDB (Mongoose), EJS, Passport (sessions), Cloudinary (images), Mapbox (maps + geocoding), Bootstrap 5.

## Features
- **Two account types with separate signup and login pages**
  - Guests: `/signup` and `/login` - can book stays, see "My trips", cancel bookings and review stays they were confirmed for
  - Hosts: `/host/signup` and `/host/login` - can create/edit/delete listings, see "My listings" and accept or decline booking requests
  - A guest account can't use the host login (and vice versa); the role is set by the signup page used, never by form data
- **Bookings:** date picker with live price (nights x price + 18% GST), overlap protection against confirmed bookings, host confirm/decline, guest cancel. No payment is taken.
- Sessions in MongoDB, hashed passwords
- Create, edit, delete listings with image upload (Cloudinary) and automatic geocoding (Mapbox)
- Category filters, text search (title / city / country) and pagination
- Reviews with star ratings, average rating on cards and listing pages; guests can review after a host confirms their booking, one review per guest, only the author can delete
- Interactive map on every listing page
- "Show total after taxes" (18% GST) toggle
- Security: Helmet (CSP), rate-limited auth, NoSQL-injection sanitizing, Joi validation, hardened cookies, authorization checks on every write route

## Run it locally

**Prerequisites:** Node.js 18+ and either a local MongoDB or a free MongoDB Atlas cluster.

1. Install dependencies
   ```bash
   npm install
   ```
2. Create your env file
   ```bash
   cp .env.example .env        # Windows: copy .env.example .env
   ```
   Fill in `.env`:
   | Variable | Where to get it |
   |---|---|
   | `ATLASDB_URL` | Local: `mongodb://127.0.0.1:27017/wanderlust`, or your Atlas connection string |
   | `SECRET` | Any long random string. Generate one: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET` | Cloudinary dashboard (free account) |
   | `MAP_TOKEN` | Mapbox **public** token (starts with `pk.`), free account |
3. (Optional) Load sample data
   ```bash
   npm run seed
   ```
   This adds 29 sample listings, a **host** account (`demo` / `demo12345`, log in at `/host/login`) and a **guest** account (`guest` / `guest12345`, log in at `/login`). It does nothing if listings already exist. `npm run seed:reset` **deletes all listings, reviews and bookings** first.
4. Start the app
   ```bash
   npm run dev      # auto-restarts on changes (Node 18.11+)
   # or
   npm start
   ```
5. Open http://localhost:8080

The app refuses to start with a clear message if a required variable is missing.

## Already have users from the old version?
Run `npm run migrate:roles` once. Anyone who owns a listing becomes a host; everyone else becomes a guest.

## Try the booking flow
1. Log in as the guest at `/login`, open a listing and request dates.
2. Log out, log in as the host at `/host/login`, open **Bookings** and confirm the request.
3. Log back in as the guest: the stay shows as confirmed in **My trips**, and you can now leave a review.

## Deploying (e.g. Render)
- Build command: `npm install`  |  Start command: `npm start`
- Set `NODE_ENV=production` and all variables from `.env.example` in the host's dashboard (do not upload `.env`).
- In MongoDB Atlas, allow your host's IP (or `0.0.0.0/0`) under Network Access.

## Project structure
```
app.js              server setup, security, sessions, error handling
routes/             URL -> controller wiring
controllers/        request handling logic
models/             Mongoose schemas (User, Listing, Review, Booking)
middleware.js       auth, ownership and validation middleware
schema.js           Joi validation schemas
utils/categories.js categories used by model, filters and forms
views/              EJS templates (layouts, includes, listings, users, pages)
public/             CSS and client-side JS
init/               seed data + seed script
```

## Ideas for next steps
Online payments (e.g. Razorpay), email notifications, wishlists/favorites, multiple images per listing, email verification and password reset, automated tests (Jest + Supertest).
