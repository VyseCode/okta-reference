# Okta Workforce Identity Reference

A high-fidelity, local-only reference for an Okta-style identity administration console. It uses synthetic organization data and is intended for UI and workflow exploration—not production identity management.

## What is included

- Admin overview, organization summary, sign-in trend, identity health, and recent activity.
- Application catalog with create, edit, enable/disable, search, filters, and delete.
- People directory with create, edit, suspend/activate, search, filters, and delete.
- Directory groups with create, edit, delete, and membership management.
- Authenticator catalog and simulated sign-on/MFA policy switches.
- Filterable System Log with event details and CSV export.
- MongoDB persistence for people, applications, groups, policies, and audit events.
- Zod request validation and idempotent sample-data upserts.

## Local setup

Requirements: Node.js 20.9+, npm, and a local MongoDB server.

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

Open [http://127.0.0.1:4011](http://127.0.0.1:4011). The app binds to loopback only. The default database is `okta_ref` at `mongodb://127.0.0.1:27017/okta_ref`; set `MONGODB_URI` in `.env` to override it.

To run a production build:

```bash
npm run lint
npm run typecheck
npm run build
npm start
```

`npm start` serves the production build on `127.0.0.1:4011`.

## Demo data

The seed script inserts 12 synthetic users, 9 applications, 5 groups, 4 policies, and 15 log events. It uses upserts with `$setOnInsert`; re-running it does not replace edits or duplicate records. It never drops collections.

All records use fictional `acme.example` addresses. The “Alex Morgan” admin shown in the console is a local UI persona, not an authenticated user.

## Simulation boundaries

This project has no authentication or authorization layer. Keep it on loopback and use synthetic data only. It does not implement SSO, credential storage, login sessions, identity verification, MFA delivery, email, SCIM provisioning, external identity providers, or application connections. Policy and authenticator controls update or display local demo configuration only.

## Routes

| Route | Purpose |
| --- | --- |
| `/dashboard` | Organization overview |
| `/applications` | Application catalog and integration records |
| `/directory/people` | User directory |
| `/directory/groups` | Groups and membership |
| `/security/authenticators` | Authenticator catalog preview |
| `/security/policies` | Sign-on and MFA policy simulation |
| `/reports/system-log` | Searchable local audit trail |

## API

The App Router exposes JSON endpoints under `/api`: `/health`, `/dashboard`, `/applications`, `/users`, `/groups`, `/policies`, and `/logs`. Mutations are validated and recorded in the local System Log.

## Validation

```bash
npm run lint
npm run typecheck
npm run build
npm run seed
npm run smoke:browser
```

The browser smoke script uses Playwright with the system Chrome at `/usr/bin/google-chrome` (override with `CHROME_PATH` if needed).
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
