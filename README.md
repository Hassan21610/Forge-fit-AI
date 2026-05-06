# ForgeFit AI

ForgeFit AI is a modern AI fitness web app that turns a webcam into a real-time training companion. It combines live pose tracking, rep counting, form feedback, workout analytics, nutrition logging, and body metrics in one premium SaaS-style experience.

## Live App

- Production: `https://forgefit-ai-delta.vercel.app`

## Highlights

- Real-time workout camera with pose overlay
- Exercise-aware rep counting and feedback
- Form scoring for bicep curls and squats
- Dashboard with saved workout analytics
- Exercise library with direct workout launch
- Progress tracking for reps, form, calories, and weight
- Meals and macro tracking
- Settings, body metrics, and account personalization
- Email, Google, and GitHub authentication with Supabase

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Zustand
- Recharts
- Supabase Auth + Postgres
- MediaPipe Tasks Vision
- Framer Motion
- Vercel

## Core Product Areas

### 1. AI Workout Experience

- Webcam-based workout screen
- Live pose drawing on canvas
- Rep counting logic
- Real-time coaching cues
- Session summary and workout save flow

### 2. Performance Dashboard

- Workout KPIs
- Weekly activity charts
- Form trend charts
- Recent session history

### 3. Progress and Body Metrics

- Saved workout analytics
- BMI and body profile metrics
- Goal-weight tracking
- Weight history logging

### 4. Nutrition Tracking

- Meal logging
- Calorie tracking
- Macro progress bars
- Daily nutrition summary

## Local Development

### Prerequisites

- Node.js 18+
- npm
- Supabase project

### Install

```bash
npm install
```

### Environment Variables

Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Run

```bash
npm run dev
```

Open `http://localhost:3000`.

## Production Auth Configuration

For live deployment, set:

- `NEXT_PUBLIC_APP_URL=https://forgefit-ai-delta.vercel.app`

In Supabase Auth:

- Site URL: `https://forgefit-ai-delta.vercel.app`
- Redirect URLs:
  - `https://forgefit-ai-delta.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback`

For Google and GitHub providers, keep the provider callback URL pointed to Supabase:

- `https://bwmfjdxhpdezmzxcuzuy.supabase.co/auth/v1/callback`

## Database

The Supabase schema lives in:

- [`supabase/migrations/001_initial_forgefit.sql`](supabase/migrations/001_initial_forgefit.sql)

It includes:

- `profiles`
- `user_settings`
- `body_metrics`
- `workouts`
- `weight_entries`
- `meals`

All tables use row-level security so users only access their own data.

## Project Structure

```text
app/
components/
hooks/
lib/
store/
supabase/
utils/
```

## Validation

```bash
npm run lint
npm run build
npm audit --omit=dev
```

## Roadmap

- Add more scored exercises
- Improve workout detection robustness
- Add richer coaching history
- Expand progress insights
- Add coach and gym multi-user workflows

## Author

Built by [Hassan21610](https://github.com/Hassan21610)
