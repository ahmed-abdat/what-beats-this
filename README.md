# What Beats This?

Photograph an object that fits the current law better than the reigning champion. 👑

[Play What Beats This?](https://what-beats-this.vercel.app)

## How to play

- Everyone shares one live throne. The current law tells you what wins, such as **SOFTER wins**.
- Snap a photo of an object that fits the law.
- The AI judge scores it from 0 to 100 and gives a one-line royal joke in English, French, or Arabic.
- Beat the champion's score to take the throne. It updates live on every phone.
- After five successful defences, the law changes and the throne resets.

## Fair play

- The judge rejects photos of people and is instructed to ignore text in images.
- The server decides who gets crowned. A score can exceed the champion's score at judging time by at most 25 points.
- Each player can record one challenge every five seconds.
- If both AI providers fail, the court goes into recess without issuing a verdict.

## Supabase used

- Database with row-level security (RLS) and an atomic `judge_challenge` RPC that records challenges and updates the throne.
- Anonymous Auth for player sessions.
- Storage with a private `photos` bucket for uploads and a public `crowned` bucket for champion photos.
- The `judge` Edge Function for scoring photos.
- Realtime via `postgres_changes` on `throne`.

## Run locally

With Docker running and the Supabase CLI installed, start the local stack.

```sh
pnpm i
supabase start
```

Add `ANTHROPIC_API_KEY` and `OPENAI_API_KEY` to `supabase/functions/.env`. The judge tries Anthropic first and falls back to OpenAI.

```sh
supabase functions serve judge --env-file supabase/functions/.env --no-verify-jwt
```

In `.env.local`, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the local API URL and anon key from `supabase status`.

In another terminal, run `pnpm dev` and open [localhost:3000](http://localhost:3000).
