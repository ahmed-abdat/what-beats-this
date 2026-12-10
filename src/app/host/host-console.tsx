"use client";

import type { User } from "@supabase/supabase-js";
import {
  Copy,
  ExternalLink,
  EyeOff,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  UserX,
} from "lucide-react";
import Link from "next/link";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { MARK_PATH } from "@/components/brand/logo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  type Challenge,
  type Player,
  supabase,
  type Throne,
} from "@/lib/supabase";

type HostPlayer = Pick<Player, "id" | "name" | "house"> & { banned: boolean };
type Section = "game" | "settings" | "players" | "entries";
type Feedback = { section: Section; message: string; error: boolean };
type Confirmation = {
  kind: "confirm";
  section: Section;
  action: string;
  description: ReactNode;
  rpc: string;
  args: Record<string, unknown>;
  success: string;
};
type Rename = { kind: "rename"; section: Section; playerId: string };

const STATUS_LABEL: Record<NonNullable<Throne["status"]>, string> = {
  lobby: "Lobby: players can join, rounds are not running",
  live: "Live: rounds are running",
  paused: "Paused: clock frozen, photos refused",
  ended: "Ended: final ranking on the stage",
};
const ROUND_LENGTHS = [30, 45, 60, 90];
const POPOVER_CLASSES = "bg-[#16130E] text-[#F6EFE0] ring-white/10";
const INPUT_CLASSES =
  "h-11 min-w-0 bg-[#16130E] px-3 text-base text-[#F6EFE0] border-white/10 focus-visible:border-[#E8B94A] focus-visible:ring-[#E8B94A]/25";
const SWITCH_CLASSES =
  "data-checked:bg-[#E8B94A] data-unchecked:bg-white/25 data-checked:[&_[data-slot=switch-thumb]]:bg-[#0D0B08]";
const MUTED_CLASSES = "text-sm text-[#F6EFE0]/70";
const ERROR_CLASSES = "wrap-anywhere text-sm text-[#E26D7F]";

/** Host console: magic-link sign in, then server-checked controls. The server decides who is a host. */
export function HostConsole() {
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState<{
    userId: string;
    allowed: boolean;
    error?: string;
  } | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authAction, setAuthAction] = useState<"send" | "sign-out" | null>(
    null,
  );
  const authRequest = useRef(0);
  const host = access?.userId === user?.id ? access : null;

  const refresh = useCallback(async () => {
    const request = ++authRequest.current;
    const { data } = await supabase.auth.getUser();
    if (request !== authRequest.current) return;
    const nextUser = data.user?.is_anonymous ? null : data.user;
    setUser(nextUser);
    if (!nextUser) {
      setAccess(null);
      return;
    }
    const { data: allowed, error } = await supabase.rpc("is_host");
    if (request === authRequest.current) {
      setAccess({
        userId: nextUser.id,
        allowed: allowed === true,
        error: error?.message,
      });
    }
  }, []);

  useEffect(() => {
    void refresh();
    let timer: ReturnType<typeof setTimeout>;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      clearTimeout(timer);
      // Run SDK calls after the auth callback releases its lock.
      timer = setTimeout(refresh, 0);
    });
    return () => {
      authRequest.current += 1;
      clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, [refresh]);

  const sendLink = async () => {
    setError(null);
    setAuthAction("send");
    const { error: e } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/host` },
    });
    if (e) setError(e.message);
    else setSent(true);
    setAuthAction(null);
  };

  const signOut = async () => {
    setError(null);
    setAuthAction("sign-out");
    const { error } = await supabase.auth.signOut();
    if (error) setError(error.message);
    else {
      setSent(false);
      await refresh();
    }
    setAuthAction(null);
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
              disabled={authAction !== null}
              onClick={signOut}
            >
              <LogOut className="size-4" aria-hidden />{" "}
              {authAction === "sign-out" ? "Signing out…" : "Sign out"}
            </Button>
          ) : null}
        </header>

        {!user ? (
          <section className="flex flex-col gap-3">
            <p className="text-[#F6EFE0]/80">
              Sign in with your email. We send a one-time link; no password.
            </p>
            <p className="text-sm text-[#F6EFE0]/70">
              Signing in on this device ends the player session in this
              browser. Players here will start again as a new anonymous player.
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
                <Label htmlFor="host-email" className="sr-only">
                  Email
                </Label>
                <Input
                  id="host-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-12 min-w-0 flex-1 rounded-xl bg-[#16130E] px-4 text-base outline-none ring-1 ring-white/10 focus:ring-[#E8B94A]"
                  disabled={authAction !== null}
                />
                <Button
                  type="submit"
                  size="lg"
                  className="h-12"
                  disabled={authAction !== null}
                >
                  {authAction === "send" ? "Sending…" : "Send link"}
                </Button>
              </form>
            )}
          </section>
        ) : host?.error ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className={ERROR_CLASSES}>
              {host.error}
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                setAccess(null);
                void refresh();
              }}
            >
              Retry host check
            </Button>
          </div>
        ) : host?.allowed === false ? (
          <section className="flex flex-col gap-2">
            <p>You are signed in, but this account is not a host.</p>
            <p className="text-sm text-[#F6EFE0]/70">
              Ask the owner to add this account id:{" "}
              <code className="select-all">{user.id}</code>
            </p>
          </section>
        ) : host?.allowed ? (
          <Controls key={user.id} />
        ) : (
          <p className="text-[#F6EFE0]/70">Checking…</p>
        )}
        {error ? (
          <p role="alert" className={ERROR_CLASSES}>
            {error}
          </p>
        ) : null}
      </div>
    </main>
  );
}

function Controls() {
  const [throne, setThrone] = useState<Throne | null>(null);
  const [feed, setFeed] = useState<Challenge[] | null>(null);
  const [players, setPlayers] = useState<HostPlayer[] | null>(null);
  const [loadErrors, setLoadErrors] = useState<
    Partial<Record<Section, string>>
  >({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState<Section | null>(null);
  const [modal, setModal] = useState<Confirmation | Rename | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);
  const writing = useRef(false);
  const loadRequest = useRef(0);
  const appliedRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++loadRequest.current;
    const [game, entries, roster] = await Promise.all([
      supabase.from("throne").select("*").eq("id", 1).single(),
      supabase
        .from("challenges")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(15),
      supabase
        .from("players")
        .select("id,name,house,banned")
        .order("name")
        .order("id"),
    ]);
    if (request <= appliedRequest.current) return;
    appliedRequest.current = request;
    if (game.data) setThrone(game.data as Throne);
    if (entries.data) setFeed(entries.data as Challenge[]);
    if (roster.data) setPlayers(roster.data as HostPlayer[]);
    setLoadErrors({
      game: game.error?.message,
      entries: entries.error?.message,
      players: roster.error?.message,
    });
  }, []);

  useEffect(() => {
    void load();
    const channel = supabase
      .channel("host")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "throne" },
        load,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "challenges" },
        load,
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void load();
      });
    const refreshVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    // Players are outside the Realtime publication; joins can occur between verdicts.
    const interval = window.setInterval(refreshVisible, 8000);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      appliedRequest.current = loadRequest.current;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshVisible);
      void supabase.removeChannel(channel);
    };
  }, [load]);

  const run = async (
    section: Section,
    rpc: string,
    args: Record<string, unknown>,
    success: string,
  ) => {
    if (writing.current) return;
    writing.current = true;
    setPending(section);
    setFeedback(null);
    setDialogError(null);
    const reportError = (message: string) => {
      if (modalOpen) setDialogError(message);
      else setFeedback({ section, message, error: true });
    };
    try {
      const { error } = await supabase.rpc(rpc, args);
      if (error) reportError(error.message);
      await load();
      if (!error) {
        setFeedback({ section, message: success, error: false });
        if (modalOpen) setModalOpen(false);
      }
    } catch (error) {
      reportError(
        error instanceof Error ? error.message : "Could not reach the server.",
      );
    } finally {
      writing.current = false;
      setPending(null);
    }
  };

  const showModal = (nextModal: Confirmation | Rename) => {
    setFeedback(null);
    setDialogError(null);
    setModal(nextModal);
    setModalOpen(true);
  };

  const status = throne?.status;
  const busy = pending !== null;
  const gameDisabled = busy || !throne || Boolean(loadErrors.game);
  const settings = {
    p_round_seconds: throne?.round_seconds ?? 45,
    p_jesters: throne?.jesters_enabled ?? true,
    p_voice: throne?.voice_enabled ?? true,
  };
  const roundLengths = ROUND_LENGTHS.includes(settings.p_round_seconds)
    ? ROUND_LENGTHS
    : [...ROUND_LENGTHS, settings.p_round_seconds].sort((a, b) => a - b);
  const roundOptions = roundLengths.map((seconds) => ({
    value: seconds,
    label: `${seconds} s`,
  }));
  const saveSettings = (changes: Partial<typeof settings>) =>
    run(
      "settings",
      "host_settings",
      { ...settings, ...changes },
      "Settings saved",
    );
  const rosterById = new Map(players?.map((player) => [player.id, player]));

  const sectionFeedback = (section: Section) => {
    if (pending === section && !modalOpen)
      return <output className={MUTED_CLASSES}>Applying change…</output>;
    if (feedback?.section !== section) return null;
    return feedback.error ? (
      <p role="alert" className={ERROR_CLASSES}>
        {feedback.message}
      </p>
    ) : (
      <output className="text-sm text-[#E8B94A]">{feedback.message}</output>
    );
  };

  const playerActions = (
    section: "players" | "entries",
    player: Pick<HostPlayer, "id" | "name" | "banned">,
  ) => (
    <div className="flex flex-wrap items-center justify-end gap-1">
      <Button
        size="sm"
        variant="ghost"
        aria-label={`Rename ${player.name}`}
        disabled={busy}
        onClick={() => {
          setName(player.name);
          showModal({ kind: "rename", section, playerId: player.id });
        }}
      >
        Rename
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={`Kick ${player.name}`}
        disabled={busy || player.banned}
        onClick={() =>
          showModal({
            kind: "confirm",
            section,
            action: "Kick player",
            description: (
              <>
                <bdi>{player.name}</bdi> will no longer be able to play. The ban
                applies only to the anonymous account they played with; a new
                anonymous sign-in on another device can play again.
              </>
            ),
            rpc: "host_kick_player",
            args: { p_player: player.id },
            success: "Player kicked",
          })
        }
      >
        <UserX aria-hidden />
      </Button>
    </div>
  );

  return (
    <div className="flex flex-col gap-8">
      <JoinLinks />

      <section className="flex flex-col gap-3">
        <h2 className={MUTED_CLASSES}>Game</h2>
        {loadErrors.game ? (
          <p role="alert" className={ERROR_CLASSES}>
            {loadErrors.game}
          </p>
        ) : null}
        {throne ? (
          <p className="text-lg">
            Round <b>{throne.round_no}</b> · {throne.law}
            {status ? (
              <>
                {" "}
                · <span className="text-[#E8B94A]">{STATUS_LABEL[status]}</span>
              </>
            ) : null}
          </p>
        ) : !loadErrors.game ? (
          <output className={MUTED_CLASSES}>Loading game…</output>
        ) : null}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Button
            size="lg"
            disabled={gameDisabled}
            onClick={() =>
              run(
                "game",
                "host_set_status",
                { p_status: "live" },
                "Game is live",
              )
            }
          >
            <Play className="size-4" aria-hidden />
            {status === "paused" ? "Resume" : "Start"}
          </Button>
          <Button
            size="lg"
            variant="secondary"
            disabled={gameDisabled || status !== "live"}
            onClick={() =>
              run("game", "host_set_status", { p_status: "paused" }, "Paused")
            }
          >
            <Pause className="size-4" aria-hidden /> Pause
          </Button>
          <Button
            size="lg"
            variant="secondary"
            disabled={gameDisabled}
            onClick={() =>
              run("game", "host_next_round", {}, "Next round started")
            }
          >
            <SkipForward className="size-4 rtl:-scale-x-100" aria-hidden /> Next
            round
          </Button>
          <Button
            size="lg"
            variant="secondary"
            disabled={gameDisabled}
            onClick={() =>
              showModal({
                kind: "confirm",
                section: "game",
                action: "End game",
                description:
                  "Rounds will stop and the stage will show the final ranking.",
                rpc: "host_set_status",
                args: { p_status: "ended" },
                success: "Game ended",
              })
            }
          >
            <Square className="size-4" aria-hidden /> End game
          </Button>
          <Button
            size="lg"
            variant="destructive"
            className="text-[#E26D7F]"
            disabled={gameDisabled}
            onClick={() =>
              showModal({
                kind: "confirm",
                section: "game",
                action: "New game",
                description:
                  "The round, house wins, and throne will reset. Game history will be kept.",
                rpc: "host_new_game",
                args: {},
                success: "New game ready in the lobby",
              })
            }
          >
            <RotateCcw className="size-4" aria-hidden /> New game
          </Button>
        </div>
        {sectionFeedback("game")}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className={MUTED_CLASSES}>Settings</h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-2">
            <Label id="host-round-length-label" htmlFor="host-round-length">
              Round length
            </Label>
            <Select
              items={roundOptions}
              value={settings.p_round_seconds}
              disabled={gameDisabled}
              onValueChange={(value) => {
                if (value !== null)
                  void saveSettings({ p_round_seconds: value });
              }}
            >
              <SelectTrigger
                id="host-round-length"
                aria-labelledby="host-round-length-label"
                className="min-w-20 border-white/10 bg-[#16130E] text-[#F6EFE0] focus-visible:border-[#E8B94A] data-[size=default]:h-11"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                className={POPOVER_CLASSES}
                alignItemWithTrigger={false}
              >
                <SelectGroup>
                  {roundOptions.map(({ value, label }) => (
                    <SelectItem
                      key={value}
                      value={value}
                      className="focus:bg-[#E8B94A] focus:text-[#0D0B08]"
                    >
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label id="host-jesters-label" htmlFor="host-jesters">
              Jesters
            </Label>
            <Switch
              id="host-jesters"
              aria-labelledby="host-jesters-label"
              className={SWITCH_CLASSES}
              checked={settings.p_jesters}
              disabled={gameDisabled}
              onCheckedChange={(checked) =>
                saveSettings({ p_jesters: checked })
              }
            />
          </div>
          <div className="flex items-center gap-2">
            <Label id="host-voice-label" htmlFor="host-voice">
              Judge voice
            </Label>
            <Switch
              id="host-voice"
              aria-labelledby="host-voice-label"
              className={SWITCH_CLASSES}
              checked={settings.p_voice}
              disabled={gameDisabled}
              onCheckedChange={(checked) => saveSettings({ p_voice: checked })}
            />
          </div>
        </div>
        {sectionFeedback("settings")}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="host-players">
        <h2 id="host-players" className={MUTED_CLASSES}>
          Players
        </h2>
        {loadErrors.players ? (
          <p role="alert" className={ERROR_CLASSES}>
            {loadErrors.players}
          </p>
        ) : null}
        {players?.length ? (
          <table className="w-full table-fixed text-start text-sm">
            <thead className="text-[#F6EFE0]/70">
              <tr>
                <th scope="col" className="py-2 pe-2 text-start font-medium">
                  Name
                </th>
                <th
                  scope="col"
                  className="w-14 py-2 pe-2 text-start font-medium sm:w-24"
                >
                  House
                </th>
                <th
                  scope="col"
                  className="w-14 py-2 pe-2 text-start font-medium sm:w-24"
                >
                  Banned
                </th>
                <th scope="col" className="w-25 text-end">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {players.map((player) => (
                <tr key={player.id}>
                  <th
                    scope="row"
                    className="py-2 pe-2 text-start font-medium wrap-anywhere"
                  >
                    <bdi>{player.name}</bdi>
                  </th>
                  <td className="py-2 pe-2 capitalize">{player.house}</td>
                  <td className="py-2 pe-2">{player.banned ? "Yes" : "No"}</td>
                  <td className="py-2">{playerActions("players", player)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : !loadErrors.players ? (
          <output className={MUTED_CLASSES}>
            {players ? "No players yet." : "Loading players…"}
          </output>
        ) : null}
        {sectionFeedback("players")}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className={MUTED_CLASSES}>Moderation · latest verdicts</h2>
        {loadErrors.entries ? (
          <p role="alert" className={ERROR_CLASSES}>
            {loadErrors.entries}
          </p>
        ) : null}
        {feed?.length ? (
          <ul className="flex flex-col divide-y divide-white/5">
            {feed.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate">
                    <bdi className="font-semibold">{entry.label}</bdi> ·{" "}
                    {entry.score}
                    {entry.name ? (
                      <>
                        {" "}
                        · <bdi>{entry.name}</bdi>
                      </>
                    ) : null}
                  </p>
                  <p dir="auto" className="truncate text-sm text-[#F6EFE0]/70">
                    {entry.joke}
                  </p>
                  {entry.hidden ? (
                    <p className={MUTED_CLASSES}>Hidden from stage</p>
                  ) : null}
                </div>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Hide ${entry.label} from stage`}
                  disabled={busy || entry.hidden}
                  onClick={() =>
                    showModal({
                      kind: "confirm",
                      section: "entries",
                      action: "Hide entry",
                      description: (
                        <>
                          <bdi>{entry.label}</bdi> will be hidden from the
                          stage.
                        </>
                      ),
                      rpc: "host_hide_challenge",
                      args: { p_id: entry.id },
                      success: "Entry hidden",
                    })
                  }
                >
                  <EyeOff aria-hidden />
                </Button>
                {entry.player
                  ? playerActions(
                      "entries",
                      rosterById.get(entry.player) ?? {
                        id: entry.player,
                        name: entry.name ?? "Player",
                        banned: false,
                      },
                    )
                  : null}
              </li>
            ))}
          </ul>
        ) : !loadErrors.entries ? (
          <output className={MUTED_CLASSES}>
            {feed ? "No entries yet." : "Loading entries…"}
          </output>
        ) : null}
        {sectionFeedback("entries")}
      </section>

      <Dialog
        open={modalOpen && modal?.kind === "rename"}
        onOpenChange={(open, event) => {
          if (writing.current) event.cancel();
          else setModalOpen(open);
        }}
      >
        <DialogContent
          className={POPOVER_CLASSES}
          showCloseButton={false}
          initialFocus={nameInput}
        >
          <div className="flex flex-col gap-2">
            <DialogTitle>Rename player</DialogTitle>
            <DialogDescription className="text-[#F6EFE0]/70">
              The new name will appear on the stage and in previous entries.
            </DialogDescription>
          </div>
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (modal?.kind !== "rename" || writing.current) return;
              const trimmed = name.trim();
              const length = Array.from(trimmed).length;
              if (length < 2 || length > 24) {
                setDialogError("Enter a name with 2–24 characters.");
                nameInput.current?.focus();
                return;
              }
              void run(
                modal.section,
                "host_rename_player",
                { p_player: modal.playerId, p_name: trimmed },
                "Player renamed",
              );
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="host-player-name">Name</Label>
              <Input
                id="host-player-name"
                ref={nameInput}
                dir="auto"
                className={INPUT_CLASSES}
                value={name}
                disabled={busy}
                aria-invalid={Boolean(dialogError)}
                aria-describedby={dialogError ? "host-rename-error" : undefined}
                onChange={(event) => {
                  setName(event.target.value);
                  setDialogError(null);
                }}
              />
              {dialogError ? (
                <p
                  id="host-rename-error"
                  role="alert"
                  className={ERROR_CLASSES}
                >
                  {dialogError}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save name"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={modalOpen && modal?.kind === "confirm"}
        onOpenChange={(open, event) => {
          if (writing.current) event.cancel();
          else setModalOpen(open);
        }}
      >
        {modal?.kind === "confirm" ? (
          <AlertDialogContent
            className={`${POPOVER_CLASSES} w-[calc(100%-2rem)]`}
          >
            <div className="flex flex-col gap-2 text-start">
              <AlertDialogTitle>{modal.action}?</AlertDialogTitle>
              <AlertDialogDescription className="wrap-anywhere text-[#F6EFE0]/70">
                {modal.description}
              </AlertDialogDescription>
            </div>
            {dialogError ? (
              <p role="alert" className={ERROR_CLASSES}>
                {dialogError}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              <AlertDialogCancel variant="secondary" disabled={busy}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                className="text-[#E26D7F]"
                disabled={busy}
                onClick={() =>
                  run(modal.section, modal.rpc, modal.args, modal.success)
                }
              >
                {busy ? "Working…" : modal.action}
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        ) : null}
      </AlertDialog>
    </div>
  );
}

function JoinLinks() {
  // Links first render after the browser has verified the host.
  const joinUrl = window.location.origin;
  const [copyStatus, setCopyStatus] = useState<
    "pending" | "copied" | "unavailable" | null
  >(null);

  const copyJoinUrl = async () => {
    setCopyStatus("pending");
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("unavailable");
    }
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor="host-join-url">Join link</Label>
        <Button
          nativeButton={false}
          variant="ghost"
          render={
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              prefetch={false}
            />
          }
        >
          <ExternalLink aria-hidden /> Open stage
          <span className="sr-only"> (opens in a new tab)</span>
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <Input
          id="host-join-url"
          dir="ltr"
          className={INPUT_CLASSES}
          value={joinUrl}
          onFocus={(event) => event.currentTarget.select()}
          readOnly
        />
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="h-11"
          aria-label="Copy join link"
          disabled={copyStatus === "pending"}
          onClick={copyJoinUrl}
        >
          <Copy aria-hidden />{" "}
          {copyStatus === "pending" ? "Copying…" : "Copy link"}
        </Button>
      </div>
      {copyStatus === "copied" ? (
        <output className="text-sm text-[#E8B94A]">Join link copied</output>
      ) : null}
      {copyStatus === "unavailable" ? (
        <p role="alert" className={ERROR_CLASSES}>
          Select and copy the link manually.
        </p>
      ) : null}
    </section>
  );
}
