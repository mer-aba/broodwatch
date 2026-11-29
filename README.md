# BroodWatch

<div align="center">

**A calm, farmer-friendly workspace for flock records, farm monitoring, and poultry guidance.**

[Getting started](#getting-started) • [Features](#features) • [Routes](#application-routes) • [Configuration](#configuration) • [Project structure](#project-structure)

</div>

---

BroodWatch is a poultry farm management prototype designed around the practical routines of smallholder and commercial poultry farming. It brings flock organisation, environmental observations, daily records, explainable alerts, reports, and source-aware poultry knowledge into one consistent interface.

The product experience includes a public marketing site, account flows, onboarding, and a protected farm workspace. It uses a forest-green and sage visual system throughout, with responsive layouts for desktop and mobile.

## Table of contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Available scripts](#available-scripts)
- [Application routes](#application-routes)
- [Project structure](#project-structure)
- [Prototype status](#prototype-status)
- [Data and security notes](#data-and-security-notes)
- [Development guidelines](#development-guidelines)

## Features

### Flock and farm organisation

- Organise a farm into houses and pens
- Create and review flocks and batches
- Track initial, current, and active bird counts
- Follow bird placements and movements
- Manage multiple farm areas from a unified workspace

### Daily farm operations

- Record feed and water
- Log egg production
- Monitor weight and health observations
- Review mortality and treatment records
- Plan vaccination and recurring farm tasks
- Review inventory and operational activity

### Monitoring and intelligence

- Review temperature and humidity readings
- Understand environmental trends and data freshness
- Inspect explainable anomaly alerts
- Separate missing data from confirmed concerns
- View trends and analytical summaries
- Access practical MAAIF-reference material

### Knowledge and advisory tools

- Browse the poultry knowledge library
- Ask the BroodWatch assistant a farming question
- Keep source and flock applicability visible
- Present straightforward next steps for further review

### Account and administration

- Email and password sign-up
- Email confirmation and login
- Password recovery and reset
- Session refresh and secure sign-out
- Administrator-only navigation areas
- Mobile navigation and responsive application shell

## Technology stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 App Router |
| UI | React 19 |
| Language | JavaScript and JSX |
| Styling | Tailwind CSS 4 and project component styles |
| Authentication | Supabase Auth with `@supabase/ssr` |
| Charts | Recharts |
| Icons | Lucide React |
| Package manager | pnpm |

## Getting started

### Prerequisites

- Node.js 20.9 or newer
- pnpm
- A Supabase project for authentication

### Installation

```sh
pnpm install
```

Create a local environment file:

```sh
cp .env.local.example .env.local
```

If an example file is not present, create `.env.local` and add the Supabase variables described in [Configuration](#configuration).

Start the development server:

```sh
pnpm dev
```

Open `http://localhost:3000`.

## Configuration

Configure these environment variables in `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000
```

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anonymous key |
| `NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL` | Optional preview redirect URL used in development |

> Never add the Supabase service-role key or another server secret to `NEXT_PUBLIC_*` variables.

Supabase Auth provides email sign-up, login, recovery, reset, sign-out, session refresh, and callback handling. Email confirmation must be configured in the Supabase project before account creation can proceed to onboarding.

The protected application routes call `auth.getUser()` on the server. The root `proxy.js` refreshes sessions and cookies. Administrator-only areas are expected to use server-controlled `app_metadata.role`, rather than editable user metadata.

## Available scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Start the production build |
| `pnpm run format` | Format application, component, library, and configuration files |
| `pnpm run format:check` | Check formatting without changing files |

There is currently no automated test script. Use the formatting check and manually verify auth, route, and responsive behaviour in the running application.

## Application routes

### Public pages

| Route | Purpose |
| --- | --- |
| `/` | Marketing homepage |
| `/about` | Product overview |
| `/contact` | Contact form preview |
| `/privacy` | Draft privacy policy |
| `/terms` | Draft terms of use |

### Authentication

| Route | Purpose |
| --- | --- |
| `/auth/login` | Email and password login |
| `/auth/sign-up` | Account creation |
| `/auth/sign-up-success` | Post-sign-up confirmation instructions |
| `/auth/verify-email` | Email verification instructions |
| `/auth/forgot-password` | Request a password-reset email |
| `/auth/reset-password` | Set a new password |
| `/auth/error` | Authentication error state |
| `/auth/callback` | Exchange the authentication callback code for a session |

### Protected workspace

| Route | Purpose |
| --- | --- |
| `/onboarding` | Protected farm setup wizard |
| `/dashboard` | Protected application workspace |

The dashboard is a component-driven prototype with navigation for farms, operations, monitoring, advisory tools, reporting, devices, settings, and administration.

## Project structure

```text
app/
  (marketing)/       Public homepage and information pages
  (auth)/            Login, registration, and recovery routes
  (onboarding)/      Protected farm setup experience
  (app)/dashboard/   Protected application entry point

components/
  administration/    Devices, evaluation, and user-management screens
  advisory/          Knowledge library and assistant interfaces
  app/               Application shell, navigation, header, and brand
  auth/              Account forms and session UI
  business/          Egg production, finance, feed, and reports
  marketing/         Public site and contact experience
  monitoring/        Environment, alerts, trends, and recommendations
  operations/        Daily records and flock operations
  shared/            Reusable application UI primitives
  ui/                Shared interface components

lib/
  supabase/          Browser, server, and session-refresh clients

public/
  references/        Public reference documents

proxy.js             Session refresh and authentication proxy
```

## Prototype status

BroodWatch is an interactive product prototype.

### Currently connected

- Supabase Auth
- Email sign-up and login
- Password recovery and reset
- Session refresh and sign-out
- Protected-route user checks
- Responsive prototype interfaces

### Demonstration or local-only areas

- Farm, flock, and house records use sample data
- Environmental readings are illustrative
- Dashboard charts and operational metrics are demo values
- The onboarding wizard keeps setup state in component memory
- The contact form does not send or store messages
- The assistant uses the prototype experience rather than a production generation service
- The knowledge library does not yet represent a complete verified reference database

No production farm-management database tables or row-level-security policies are included in this frontend build.

## Data and security notes

- Do not commit environment files or secrets
- The privacy and terms pages are drafts and require legal review before launch
- Do not present sample readings as live sensor data
- Do not present prototype assistant answers as veterinary diagnoses or medication guidance
- Verify MAAIF or other numerical guidance against the applicable source, flock category, and local veterinary advice
- Add data persistence, backup, audit, deletion, export, and access-control workflows before real farm data is used

## Development guidelines

- Preserve the existing forest-green and sage visual language
- Keep prototype values clearly labelled as demonstrations
- Use server-side authentication checks for protected actions
- Separate verified guidance from general product suggestions
- Avoid presenting missing or stale data as a health diagnosis
- Keep screens responsive and accessible
- Prefer existing shared UI primitives and project naming patterns
- Update this README when routes, environment variables, or integration status change
