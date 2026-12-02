This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Deploy with Docker

```
cp .env.example .env      # fill in GOOGLE_CALENDAR_ICS_URL and WEB3FORMS_ACCESS_KEY
docker compose up -d --build
```

The site listens on port 3000 (change with `PORT=8080` in `.env`). `WEB3FORMS_ACCESS_KEY` and `GOOGLE_CALENDAR_ICS_URL`
are read at runtime; restart with `docker compose up -d` after changing either.

### How the forms send email

A Server Action (`src/app/actions.ts`) re-checks the dates against a fresh read of the calendar and returns the
Web3Forms key; the browser then submits to Web3Forms, which emails the owner. Web3Forms' free
plan refuses server-side submissions (HTTP 403), which is why the last hop happens in the browser.

Behind a reverse proxy that doesn't forward the public host in `x-forwarded-host`, Server Actions reject the request
(Origin and Host differ). Fix the proxy, or list the public host in `SERVER_ACTIONS_ALLOWED_ORIGINS` (comma-separated,
e.g. `wendrovan.pl,www.wendrovan.pl`); it's read at build time. Put a reverse proxy (Caddy, nginx) with HTTPS in front.
