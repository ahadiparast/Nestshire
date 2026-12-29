# Nestshire on Cloudflare Pages

## Pages project
- Connect GitHub repository `ahadiparast/Nestshire`
- Production branch: `main`
- Build command: (empty)
- Build output directory: `/`

## D1 database (form storage)
1. Cloudflare dashboard -> Workers & Pages -> D1 -> Create database
2. Name: `nestshire-leads`
3. Open the Pages project -> Settings -> Functions -> D1 database bindings
4. Add binding: Variable name `DB`, D1 database `nestshire-leads`
5. Redeploy the Pages project

The `/api/contact` function creates the `contact_submissions` table automatically on first submission.
`db/schema.sql` is kept for reference/manual setup.

## Email notifications (optional, recommended)
Create a Resend account/API key, then in Pages project -> Settings -> Environment variables add:
- `RESEND_API_KEY` (secret)
- `CONTACT_NOTIFY_EMAIL` (inbox that receives new requests)
- `CONTACT_FROM_EMAIL` (optional; use a verified sender on nestshire.ca when ready)

Redeploy after adding variables/bindings.

## Domains
Add `nestshire.ca` as the primary custom domain in Pages, plus redirects/aliases for:
`www.nestshire.ca`, `nestshire.com`, `www.nestshire.com`,
`nestshirehomecare.ca`, `www.nestshirehomecare.ca`,
`nestshirehomecare.com`, `www.nestshirehomecare.com`.
