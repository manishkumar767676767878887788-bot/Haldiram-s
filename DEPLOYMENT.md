# Haldiram's E-Commerce – Deployment Guide

## Environment Variables
Configure the following variables in your hosting environment (never commit real secrets to source control):

| Variable | Purpose |
| --- | --- |
| `APP_URL` | Public HTTPS URL of your deployed storefront (used in `/sitemap.xml` and `/robots.txt`). |
| `ADMIN_PASSCODE` | Optional override passcode for Admin Dashboard sign-in. If omitted, claim the first admin account directly in `#admin`. |
| `RAZORPAY_KEY_ID` | Optional Razorpay Key ID for live online payments. Without it, checkout runs safely in test mode. |
| `RAZORPAY_KEY_SECRET` | Optional Razorpay Secret used server-side for HMAC signature verification. |
| `VITE_GA_MEASUREMENT_ID` | Optional Google Analytics 4 measurement ID. |

## Build & Start
1. Install dependencies: `npm install`
2. Type-check: `npm run lint`
3. Build client bundle: `npm run build`
4. Start production server (serves Express API + static `dist/`): `npm start`

## Data Persistence & Backups
- Application records are saved atomically to `data/database.json`.
- Product and banner uploads are stored under `public/uploads/` (strictly validated PNG/JPEG/WebP, max 2 MB).
- Administrators can export a sanitized JSON backup anytime from **Admin Dashboard → Backup & Security → Download JSON Backup** (`GET /api/admin/backup`). Password hashes and session tokens are automatically excluded.

## Security Checklist Before Going Live
- Claim your first Admin account in `#admin` or configure a strong `ADMIN_PASSCODE` secret.
- Serve traffic over HTTPS with a valid TLS certificate.
- Persist `data/` and `public/uploads/` on a durable volume or disk across container restarts.
