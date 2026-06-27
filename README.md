# ConstructionIQ

ConstructionIQ is a Next.js SaaS application for tracking modular construction projects from factory production through shipment.

## Tech Stack

- Next.js App Router
- TypeScript
- PostgreSQL
- Prisma ORM

## Getting Started

1. Install dependencies:

```bash
pnpm install
```

2. Create a local environment file:

```bash
cp .env.example .env
```

3. Apply the Prisma schema to PostgreSQL:

```bash
pnpm prisma:migrate -- --name init
```

4. Seed sample data:

```bash
pnpm db:seed
```

5. Start the development server:

```bash
pnpm dev
```

Open http://localhost:3000 to view the app.
