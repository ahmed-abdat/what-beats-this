# Decisions

- 2026-12-10: Fresh build in this repo during Builder Day; the pre-event crown repo is reference for the idea only, no code copied. Why: event rules require work done today.
- 2026-12-10: Supabase eu-west-3 Paris, Vercel functions cdg1. Why: closest to Nouakchott.
- 2026-12-10: Rules v2 in full (artifact "Game rules decision", option A): visible laws only, 45 s rounds, melting crown, beat by 3, nickname + house, holder at buzzer wins, stage roast wall, 8 s cooldown. Why: Fable + Codex critiques agreed v1 pacing breaks with a room of phones.
- 2026-12-10: Phone and desktop get different designs: phone = camera controller, desktop/projector = stage screen.
- 2026-12-10: Language: auto-detect device locale; quiet EN/FR/AR switch on the intro, then inside a menu sheet; stage shows the law bilingual (AR + FR). Why: no always-on toggle cluttering the game screen; Nouakchott room mixes AR/FR.
- 2026-12-10: Name stays "What Beats This?" in English in every locale; English is the default/fallback locale. Why: global English-first audience (Supabase judges/users); "Taj" rejected as only meaningful in Arabic.
- 2026-12-10: UI direction = B "Court in session" (Judge character as the star) with C "Throne cam" craft: premium dark ink, shutter + countdown ring, photo-first, QR stage. Why: Fable 44/60 and Codex 53/60 both picked B; owner likes C's polish; past Supabase winners lean on a character.
- 2026-12-10: Stage law shows only the active language in English; FR/AR screens keep a second-language line. Why: owner saw Arabic under English as a mistake for a global audience.
- 2026-12-10: Private rooms are self-serve: any host who verifies their email by magic link gets a room (code + QR) right away; no owner approval. Why: no waiting on the owner; spend is capped instead.
- 2026-12-10: Room caps: 150 judged photos, 3 h open, 30 players per room; 1,500 photos/day across all rooms, then judging pauses until the next day. Why: bounds AI spend (~1,250 in + 120 out tokens per photo).
- 2026-12-10: Host sign-in emails go through Resend custom SMTP on a domain the owner owns (owner pastes the key in Supabase). Why: Supabase's built-in sender only mails team addresses, a few per hour.
- 2026-12-10: Domain whatbeats.hululsoft.mr (not "court"). Why: owner OK'd the recommendation; short and readable on a QR.
- 2026-12-10: Player profiles in two steps: first "My court" stats per device (anon id, no sign-up); "Save my profile" by email magic link later. Why: zero-friction join stays; history across phones is optional.
- 2026-12-10: Court Jester plays only when no real players are active in the room. Why: owner; the bot fills silence, it must not compete with people.
