# CatGen API

REST API for CatGen — an AI-powered cat image generator with two generation modes: renaissance portrait cats and fruit-themed cats.

**Live demo:** https://cats-image-generator-ui.vercel.app
**Frontend repo:** https://github.com/naccacheantoine/cats-image-generator-ui

## Tech Stack

- **Framework:** NestJS 11 + TypeScript
- **Deployment:** Vercel (serverless, `api/index.ts` adapter)
- **Database & Storage:** Supabase (PostgreSQL + object storage)
- **AI:** Mistral AI agents (Pixtral for painting description, Mistral Medium for image generation)
- **Auth:** JWT (HS256) + bcrypt password hashing
- **Rate limiting:** `@nestjs/throttler`

## Generation Modes

**Renaissance portraits** (authenticated users, 1/day limit):
A random painting is fetched from the Met Museum public API. Pixtral describes its composition and atmosphere, then Mistral Medium generates a cat portrait in that painting's style — oil texture, chiaroscuro lighting, period-appropriate background. The cat is named automatically after the painting's artist.

**Fruit cats** (admin only):
Mistral Medium generates a cat dressed as a random fruit (orange, watermelon, pineapple, etc.).

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/signup` | Public | Create an account |
| `POST` | `/auth/login` | Public | Get a JWT token |
| `GET` | `/auth/profile` | Bearer | Get current user info |
| `GET` | `/cats` | Public | List all cats |
| `POST` | `/cats/generate/renaissance` | Bearer | Generate a renaissance portrait cat (1/day per user) |
| `POST` | `/cats/generate/fruit` | Admin only | Generate a fruit-themed cat |
| `PATCH` | `/cats/:id` | Bearer (owner or admin) | Rename a cat |
| `GET` | `/health` | Public | Health check (JWT, Mistral, Supabase) |

## Getting Started

### Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project with a `cats` table and a `cat-images` storage bucket
- A [Mistral AI](https://mistral.ai) API key

### Setup

```bash
npm install
cp .env.example .env
# Fill in your credentials in .env
npm run start:dev
```

### Environment Variables

See `.env.example` for all required variables:

```
SUPABASE_DB_URL=
SUPABASE_API_KEY=
JWT_SECRET=
JWT_EXPIRATION=24h
MISTRAL_API_KEY=
```

### Running Tests

```bash
npm run test        # unit tests
npm run test:e2e    # e2e tests
```

## Deployment

The project deploys as a Vercel serverless function via `api/index.ts`. The NestJS app is initialized lazily and reused across invocations.

```bash
vercel deploy --prod
```
