# Turboselfdrive — Car Rental Management System

Full-stack Next.js (App Router, TypeScript, Tailwind CSS v4) Car Rental Management System powered by **MongoDB**, **Firebase Authentication + Firebase Admin SDK**, and **ImageKit**.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure `.env.local` (see `.env.example`):

   - `NEXT_PUBLIC_FIREBASE_*`: Firebase Web App config (enable **Email/Password** and **Google** providers in Firebase Console).
   - `FIREBASE_ADMIN_*`: Firebase Service Account credentials for server-side ID token verification.
   - `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY`, `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT`, `IMAGEKIT_PRIVATE_KEY`: ImageKit API credentials.
   - `MONGODB_URI`, `MONGODB_DB_NAME`: MongoDB connection string and database name.
   - `ADMIN_BOOTSTRAP_EMAILS` *(optional)*: Comma-separated email addresses automatically granted `ADMIN` role on auth sync.

3. Promote an existing registered user to Admin via CLI (alternative to `ADMIN_BOOTSTRAP_EMAILS`):

   ```bash
   npm run seed:admin -- admin@example.com
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

## Key Routes

- **Customer Portal:** `/`, `/cars`, `/cars/[carId]`, `/booking/[carId]`, `/login`, `/register`, `/dashboard`, `/dashboard/bookings`, `/dashboard/bookings/[bookingId]`, `/dashboard/profile`, `/dashboard/notifications`
- **Admin Dashboard:** `/admin/login`, `/admin/dashboard`, `/admin/cars`, `/admin/cars/add`, `/admin/cars/edit/[carId]`, `/admin/bookings`, `/admin/bookings/[bookingId]`, `/admin/rentals`, `/admin/rentals/[bookingId]`, `/admin/customers`, `/admin/customers/[customerId]`, `/admin/notifications`
