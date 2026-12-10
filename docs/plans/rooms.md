# Private rooms: plan

Owner decisions (DECISIONS.md, 2026-12-10): self-serve rooms after an email magic link; per room 150 judged photos, 3 h open, 30 players; 1,500 photos/day across all rooms; host email through Resend SMTP.

## Shape

- **The throne row becomes the room.** `throne.id` stays the key. Row 1 is the public court at `/`. New columns on `throne` are `created_at`, `expires_at` (created + 3 h, null for room 1), `photo_cap int` (150, null = none), `photos_used int default 0`, `player_cap int` (30, null = none), and `title text` (host-chosen, 2–40 chars).
- **Room secrets live in `room_secrets`.** Each private room has a unique six-character code drawn from `ABCDEFGHJKMNPQRSTUVWXYZ23456789` and an owner linked to the auth user. The public court has no secret row.
- **Child rows carry the room.** `room_id bigint not null default 1 references throne(id)` on `challenges`, `rounds`, `court_events`, `judge_attempts`; index `(room_id, created_at desc)`. Existing rows stay in room 1.
- **A player is in one room at a time.** `players.room_id` (default 1). Joining another room moves the player: new house, name kept (re-suffixed if taken in that room). Name uniqueness and house balance are per room. Simpler than a (room, player) key and enough for a party game.
- **Daily cap.** `public.daily_photos (day date primary key, photos int)`, service-role only.

## Functions

- Every function that reads or writes `throne where id = 1` takes `p_room bigint default 1` and uses it; the default keeps the public court and old clients working during the rollout.
- `claim_judge_attempt(p_player, p_room)` is the spend gate, called before any AI call: room must be live and not expired; player must be in the room and not banned; `photos_used < photo_cap`; today's `daily_photos < 1500`. It increments both counters in the same transaction (a failed judge call still counts: the AI was paid). Errors: `room full`, `room expired`, `daily limit`, existing `court closed`/`banned`.
- `advance_round` / `tick_round(p_room)`: an expired room moves to `ended` on the next tick.
- `jester_move(p_room)`: only where `jesters_enabled`.
- `create_room(p_title)` requires a non-anonymous caller with an `otp` or `magiclink` AMR (same check as PR #4) and no open room. It creates a `lobby` throne row and its secret, then returns the id and code.
- `join_room(p_code)`: anonymous players; refuses when expired, ended or at `player_cap`. Returns the player row and room id.
- Host RPCs (`host_*`) take `p_room` and authorise with `is_room_host(p_room)`: owner of that room, or a global host (`is_host()`, i.e. the owner of the project, who can moderate every room).
- `hall_of_fame` view gains `room_id`; clients filter on it.

## RLS and realtime

- Room state stays publicly readable under the existing hidden-row rules. A code is the room's join secret. The creation RPC returns the new code to its owner. After creation, codes are accessible only through `resolve_room` (maps a supplied code to an open room ID), `my_rooms` (lists codes for the caller's open rooms, or all open rooms for a global host), and `room_code` (returns a code to a current member or host). Client writes stay RPC-only.
- Clients subscribe with filters: `throne` `id=eq.<room>`, child tables `room_id=eq.<room>`. The `room` broadcast channel becomes `room:<id>`.

## Edge functions

- `judge` body gains `room` (id). It reads the player's `room_id` and refuses a mismatch (403). New error mapping: `room full` → 429 `{ roomFull: true }`, `daily limit` → 429 `{ dailyLimit: true }`, `room expired` → 409 `{ closed: true }`.
- `voice`: unchanged (speaks a verdict id).

## Web

- Routes: `/` = public court (room 1). `/r/[code]` = a private room: same game UI, room resolved from the code (server component looks it up; unknown code → designed not-found page with a "join another code" field).
- Phone intro gains "Have a room code?" input; the stage lobby shows the code in large letters next to the QR (QR encodes `/r/<code>`).
- `/host`: after magic-link sign-in, "Start a room" (title) → shows code, QR, stage link, players, caps used (photos 37/150, time left). Global hosts also see a room list with close/ban.
- New copy (EN/FR/AR): room full, daily limit reached, room expired, unknown code, player cap reached.

## Rollout

1. Migration A (additive, safe on the live game): new columns with defaults, child `room_id` columns, `daily_photos`, functions recreated with `p_room default 1`. The current client keeps working against room 1.
2. Deploy `judge` with the `room` field (defaults to 1).
3. Web: room-aware game, `/r/[code]`, host "Start a room". Ship.
4. Needs the owner: Resend SMTP key pasted in Supabase (Auth → SMTP), sender on the owner's domain; then apply `docs/host-email-template.json`.

## Tests (one home each)

- SQL, pure: `claim_judge_attempt` table (room cap, daily cap, expired, wrong room, banned) on a rolled-back transaction; `create_room` refuses anonymous, password-amr and second open room; `join_room` refuses at cap.
- Host RPC authorisation: owner of room A cannot act on room B; global host can.
- Browser: one journey: host creates room → phone joins by code → snap → verdict on stage.

## Out of scope

Paid tiers, per-room custom laws, room chat, persisting rooms past expiry (they end; their Hall of Fame stays readable).

## Changes after the plan challenge (Codex, 2026-12-10; all accepted)

1. **Claim after the photo is proven.** The judge removes (single-use) the uploaded photo first, then calls `claim_judge_attempt`, then the AI. An invalid upload never consumes quota.
2. **Counters under lock.** `claim_judge_attempt` locks the room row (`select … for update`) and bumps `daily_photos` with `insert … on conflict (day) do update set photos = photos + 1 where daily_photos.photos < 1500 returning` (no row back = limit). Test: two concurrent claims at cap-1 → exactly one succeeds.
3. **No overloads.** Every function whose arguments change is `drop function … (old signature)` then `create`; grants re-applied; check `pg_proc` has one row per name afterwards. Clients and the judge deploy in the same rollout step as the migration (compat: `p_room default 1` on the new signature only).
4. **Full inventory.** Every function, trigger, view and client query that touches throne/challenges/rounds/court_events/players/judge_attempts is listed in the migration header and room-scoped (incl. `challenges_drop_late_round`, `rounds_set_winner`, `hall_of_fame`, jester paths, late-verdict logic).
5. **Judge never moves a player.** Replace `join_court()` in the judge with a read-only membership lookup (`players.room_id = p_room`, else 403 `{ wrongRoom: true }`).
6. **Joins serialised.** `join_room` locks the room row while checking `player_cap` and assigning a house and name. A partial unique index on `room_secrets (owner) where is_open` enforces one open room per owner, including when a host reopens an ended room.
7. **One room per player, said plainly.** Joining room B moves the player; an open tab still on room A gets `wrongRoom` from the judge and shows "You joined another room" with a button to go there. Documented, not silent.
8. **Host RPCs room-scoped.** Every `host_*` checks `is_room_host(p_room)` and constrains its target rows with `room_id = p_room` (kick/rename/hide only inside that room).
9. **Every read filtered.** All initial SELECTs and realtime subscriptions in game.tsx, room.ts, live-ticker, hall-of-fame, law-picker, host console filter by room; broadcast channel `room:<id>`.
10. **Migration steps.** Tables are small (hundreds of rows); `add column … default <constant>` is metadata-only (PG ≥ 11). Foreign keys added `not valid`, then `validate constraint`; indexes plain (small tables). Whole migration in one transaction; abort = transaction rollback. Applied to local first, full SQL test file run, then prod.
