# What Beats This?

A live photo party game: every phone in the room fights for one throne, judged by an AI with a deadpan royal voice.

**Play:** https://what-beats-this.vercel.app · **Vote:** https://supabase.com/builderday/city/nouakchott/p/what-beats-this

<p>
  <img src="docs/stage.png" alt="Stage screen: law, countdown, champion photo and score, houses, hall of fame, QR to join" width="68%">
  <img src="docs/phone.png" alt="Phone: law, champion photo with score, one Snap button" width="24%">
</p>

**Try it alone in 30 seconds:** open the link on a laptop (the stage, press Sound on), scan the QR with your phone, snap any object. The Judge scores it, roasts it out loud, and if the room goes quiet the Jester (an AI rival) takes the throne so you always have someone to beat. Open an incognito window for a second player.

## Play it

https://what-beats-this.vercel.app

- Phone = controller: get a funny nickname and a house (Gold or Indigo) automatically, read the law, snap one photo.
- Laptop or projector = stage: open the same URL on a big screen. It shows the law in your language, the champion's photo and score, the roast wall, and a QR code for the room to join.
- UI is English, French and Arabic (RTL); the device locale picks the default.

## How a round works

1. A visible **law** sets what wins, e.g. SOFTER, SMALLER, MORE COLORFUL, STRANGER.
2. Players photograph an object that fits the law better than the champion's.
3. The Judge scores the photo 0-100 and speaks a one-line verdict.
4. The crown **melts**: the champion's score drops by 1 point per second since crowning. To take the throne you must **beat the melted score by 3**. An empty throne takes any real object.
5. Rounds last **45 s**. At the buzzer, whoever holds the throne wins the round for their house.
6. The round winner **decrees the next law** during the first 10 s of the next round.
7. Everyone gets a round recap: winning house, the decreed law, and awards (Most insulted, Closest call).

Each player can submit one photo every 8 s (30 per hour). Every 3rd round is a STRANGER wild card. When a round goes quiet, the Jester (an AI rival) fills an empty throne with an everyday object.

## Built on Supabase

| Feature | Product | How |
|---|---|---|
| Player sessions | Anonymous Auth | No sign-up; each phone gets a user id, used for rate limits and ownership. |
| Game state and rules | Postgres + RLS | Tables `throne`, `challenges`, `players`, `rounds`, `court_events`, `judge_attempts`. Everything is publicly readable; clients write only through checked RPCs. |
| Server-side rules | `security definer` RPCs | `judge_challenge` (crowns atomically), `tick_round` (buzzer, awards, next law), `decree_law` (only the last winner, once), `claim_judge_attempt` (5 s / hourly rate limit). Execute is revoked from `anon` where it matters. |
| Live stage and phones | Realtime | `postgres_changes` on game tables; Broadcast channel `room` for emoji reactions (no DB writes). |
| Photos | Storage | Private `photos` bucket (upload into your own folder, judged once); public `crowned` bucket for champion photos; public `voice` bucket for cached audio. |
| The Judge | Edge Function `judge` | Claude vision scores the photo (`claude-sonnet-5-5`), falling back to OpenAI. The model only scores; the database decides who is crowned. |
| The Judge's voice | Edge Function `voice` | OpenAI TTS (`gpt-4o-mini-tts`), generated once per court event and stored in `voice`; later requests get the cached mp3. Only lines already written to `court_events` are spoken. |

Migrations are in `supabase/migrations/`, functions in `supabase/functions/`.

## Fairness and safety

- Photos of people, screens and mostly-text images get an "Objection" instead of a score.
- Text inside an image is never an instruction; challenger and champion names are context for the joke only and cannot change the score.
- The score is clamped: at most the champion's melted score + 25, and 100.
- Each law has fixed scoring anchors (e.g. SMALLER: car 1, laptop 25, key 70, grain of rice 99), so the same object scores about the same.
- Verdicts reach the stage only from the server (`court_events` written by the Edge Function, never by clients).
- Each photo is judged once; the private upload is not reused.
- If both AI providers fail, the court goes into **recess** instead of issuing a fake verdict.

## Run locally

Needs Docker, the Supabase CLI and pnpm.

```sh
pnpm i
supabase start
```

- `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (from `supabase status`).
- `supabase/functions/.env`: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`.

```sh
supabase functions serve --env-file supabase/functions/.env --no-verify-jwt
pnpm dev   # http://localhost:3000
```

## Built during Builder Day

Supabase Builder Day, Nouakchott, 10 Dec 2026. Fresh build in this repo that day (Supabase eu-west-3 Paris, Vercel cdg1). Design decisions are in `DECISIONS.md`.

Entry and votes: https://supabase.com/builderday/city/nouakchott/p/what-beats-this
