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

## Careers (job openings)

Openings on `/careers` are not in this repo. Staff post, edit and close them in
the Accountables dashboard (Careers → Jobs), and this site reads the published
ones from the Accountables API, re-checking at most once a minute. Candidates
apply on the site; their application goes to the API through this site's server
(`app/api/careers/[slug]/apply`), which emails it, with the resume, to the
addresses set in the dashboard (Careers → Application emails) and lists it there.

Set in the environment (`.env.local` locally; in production, the Vercel
project's Environment Variables, then redeploy):

```bash
# Production: https://product.accountables.io/api — locally the API is on :8000
ACCOUNTABLES_API_URL=http://localhost:8000
# Must match CAREERS_WEBSITE_KEY in the API's api.env (make one with: openssl rand -hex 32)
CAREERS_WEBSITE_KEY=
```

Without `ACCOUNTABLES_API_URL` the page shows no openings; without a matching
key, candidates see "Applications can't be sent right now".

A resume can be at most 4 MB: Vercel refuses a request body over 4.5 MB before
the apply route runs, so the form stops larger files first.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
