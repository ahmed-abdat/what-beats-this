"use client";

import type { User } from "@supabase/supabase-js";
import {
  EyeOff,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  UserX,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { MARK_PATH } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { type Challenge, supabase, type Throne } from "@/lib/supabase";

type Status = "lobby" | "live" | "paused" | "ended";
type HostThrone = Throne & {
  status?: Status;
  round_seconds?: number;
  jesters_enabled?: boolean;
  voice_enabled?: boolean;
};

const STATUS_LABEL: Record<Status, string> = {
  lobby: "Lobby: players can join, rounds are not running",
  live: "Live: rounds are running",
  paused: "Paused: clock frozen, photos refused",
  ended: "Ended: final ranking on the stage",
};

/** Host console: magic-link sign in, then server-checked controls. The server decides who is a host. */
export function HostConsole() {
  const [user, setUser] = useState<User | null>(null);
  const [host, setHost] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    const u = data.user;
    setUser(u && !u.is_anonymous ? u : null);
    if (!u || u.is_anonymous) return setHost(null);
    const { data: ok } = await supabase.rpc("is_host");
    setHost(ok === true);
  }, []);

  useEffect(() => {
    refresh();
    const { data: sub } = supabase.auth.onAuthStateChange(() => refresh());
    return () => sub.subscription.unsubscribe();
  }, [refresh]);

  const sendLink = async () => {
    setError(null);
    const { error: e } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/host` },
    });
    if (e) setError(e.message);
    else setSent(true);
  };

  return (
    <main className="min-h-dvh bg-[#0D0B08] px-5 py-10 text-[#F6EFE0]">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <header className="flex items-center gap-3">
          <svg
            viewBox="0 0 48 48"
            className="size-9 text-[#E8B94A]"
            fill="currentColor"
            role="img"
            aria-label="What Beats This?"
          >
            <title>What Beats This?</title>
            <path fillRule="evenodd" d={MARK_PATH} />
          </svg>
          <h1 className="text-2xl font-semibold">Host console</h1>
          {user ? (
            <Button
              variant="ghost"
              className="ms-auto"
              onClick={() => supabase.auth.signOut().then(refresh)}
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </Button>
          ) : null}
        </header>

        {!user ? (
          <section className="flex flex-col gap-3">
            <p className="text-[#F6EFE0]/80">
              Sign in with your email. We send a one-time link; no password.
            </p>
            {sent ? (
              <p className="text-[#E8B94A]">
                Check your inbox and open the link on this device
              </p>
            ) : (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendLink();
                }}
              >
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-12 min-w-0 flex-1 rounded-xl bg-[#16130E] px-4 text-base outline-none ring-1 ring-white/10 focus:ring-[#E8B94A]"
                />
                <Button type="submit" size="lg" className="h-12">
                  Send link
                </Button>
              </form>
            )}
            {error ? <p className="text-[#E26D7F]">{error}</p> : null}
          </section>
        ) : host === false ? (
          <section className="flex flex-col gap-2">
            <p>You are signed in, but this account is not a host.</p>
            <p className="text-sm text-[#F6EFE0]/70">
              Ask the owner to add this account id:{" "}
              <code className="select-all">{user.id}</code>
            </p>
          </section>
        ) : host ? (
          <Controls />
        ) : (
          <p className="text-[#F6EFE0]/70">Checking…</p>
        )}
      </div>
    </main>
  );
}

function Controls() {
  const [throne, setThrone] = useState<HostThrone | null>(null);
  const [feed, setFeed] = useState<Challenge[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [{ data: t }, { data: c }] = await Promise.all([
      supabase.from("throne").select("*").eq("id", 1).single(),
      supabase
        .from("challenges")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(15),
    ]);
    if (t) setThrone(t as HostThrone);
    if (c) setFeed(c as Challenge[]);
  }, []);

  useEffect(() => {
    load();
    const ch = supabase
      .channel("host")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "throne" },
        load,
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "challenges" },
        load,
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [load]);

  const run = async (
    fn: string,
    args: Record<string, unknown> = {},
    done?: string,
  ) => {
    setMsg(null);
    const { error } = await supabase.rpc(fn, args);
    setMsg(error ? `Refused: ${error.message}` : (done ?? "Done"));
    load();
  };

  const status = (throne?.status ?? "live") as Status;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <p className="text-sm text-[#F6EFE0]/70">Game</p>
        <p className="text-lg">
          Round <b>{throne?.round_no ?? "–"}</b> · {throne?.law ?? "–"} ·{" "}
          <span className="text-[#E8B94A]">{STATUS_LABEL[status]}</span>
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Button
            size="lg"
            onClick={() =>
              run("host_set_status", { p_status: "live" }, "Game is live")
            }
          >
            <Play className="size-4" aria-hidden />{" "}
            {status === "paused" ? "Resume" : "Start"}
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={() =>
              run("host_set_status", { p_status: "paused" }, "Paused")
            }
          >
            <Pause className="size-4" aria-hidden /> Pause
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={() => run("host_next_round", {}, "Next round started")}
          >
            <SkipForward className="size-4" aria-hidden /> Next round
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={() =>
              run("host_set_status", { p_status: "ended" }, "Game ended")
            }
          >
            <Square className="size-4" aria-hidden /> End game
          </Button>
          <Button
            size="lg"
            variant="destructive"
            onClick={() => {
              if (
                window.confirm(
                  "Start a new game? Round, house wins and the throne reset. History is kept.",
                )
              ) {
                run("host_new_game", {}, "New game ready in the lobby");
              }
            }}
          >
            <RotateCcw className="size-4" aria-hidden /> New game
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <p className="text-sm text-[#F6EFE0]/70">Settings</p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            Round length
            <select
              className="h-11 rounded-lg bg-[#16130E] px-3 ring-1 ring-white/10"
              value={throne?.round_seconds ?? 45}
              onChange={(e) =>
                run("host_settings", {
                  p_round_seconds: Number(e.target.value),
                  p_jesters: throne?.jesters_enabled ?? true,
                  p_voice: throne?.voice_enabled ?? true,
                })
              }
            >
              {[30, 45, 60, 90].map((s) => (
                <option key={s} value={s}>
                  {s} s
                </option>
              ))}
            </select>
          </label>
          <Toggle
            label="Jester"
            on={throne?.jesters_enabled ?? true}
            onChange={(v) =>
              run("host_settings", {
                p_round_seconds: throne?.round_seconds ?? 45,
                p_jesters: v,
                p_voice: throne?.voice_enabled ?? true,
              })
            }
          />
          <Toggle
            label="Judge voice"
            on={throne?.voice_enabled ?? true}
            onChange={(v) =>
              run("host_settings", {
                p_round_seconds: throne?.round_seconds ?? 45,
                p_jesters: throne?.jesters_enabled ?? true,
                p_voice: v,
              })
            }
          />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <p className="text-sm text-[#F6EFE0]/70">
          Moderation · latest verdicts
        </p>
        <ul className="flex flex-col divide-y divide-white/5">
          {feed.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate">
                  <b>{c.label}</b> · {c.score} · <bdi>{c.name}</bdi>
                </p>
                <p dir="auto" className="truncate text-sm text-[#F6EFE0]/70">
                  {c.joke}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                aria-label="Hide from stage"
                onClick={() =>
                  run("host_hide_challenge", { p_id: c.id }, "Hidden")
                }
              >
                <EyeOff className="size-4" aria-hidden />
              </Button>
              {c.player ? (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      const name = window.prompt(
                        "New name for this player",
                        c.name ?? "",
                      );
                      if (name)
                        run(
                          "host_rename_player",
                          { p_player: c.player, p_name: name },
                          "Renamed",
                        );
                    }}
                  >
                    Rename
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Remove player"
                    onClick={() => {
                      if (window.confirm(`Remove ${c.name} from the game?`)) {
                        run(
                          "host_kick_player",
                          { p_player: c.player },
                          "Player removed",
                        );
                      }
                    }}
                  >
                    <UserX className="size-4" aria-hidden />
                  </Button>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {msg ? <output className="text-[#E8B94A]">{msg}</output> : null}
    </div>
  );
}

function Toggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className="h-11 rounded-full px-4 ring-1 ring-white/10 aria-pressed:bg-[#E8B94A] aria-pressed:text-[#0D0B08]"
    >
      {label}: {on ? "on" : "off"}
    </button>
  );
}
