"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { DataTable } from "@/components/ui/data-table";
import {
  NoteBanner,
  SettingsPanelBody,
  SettingsPanelHeader,
} from "@/components/settings/settings-ui";
import {
  type AuthSession,
  disableMfa,
  enableMfa,
  getAuthMe,
  getLoginHistory,
  listAuthSessions,
  type LoginHistoryEntry,
  logoutRequest,
  type MfaSetupResponse,
  regenerateRecoveryCodes,
  revokeAuthSession,
  revokeOtherAuthSessions,
  startMfaSetup,
} from "@/lib/api";
import { describeDevice, formatDateTime, endedReasonLabel } from "@/lib/session-format";
import { toast } from "@/lib/toast";

const cardClass =
  "overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]";
const primaryButton =
  "rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButton =
  "rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60";
const dangerButton =
  "rounded-xl border border-danger/30 bg-white px-4 py-2.5 text-sm font-semibold text-danger hover:bg-[#fdecee] disabled:cursor-not-allowed disabled:opacity-60";
const codeInput =
  "h-11 w-full max-w-[220px] rounded-xl border border-border bg-input px-4 text-center text-base tracking-[0.25em] text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

type MfaMode =
  | { kind: "idle" }
  | { kind: "setup"; setup: MfaSetupResponse }
  | { kind: "codes"; codes: string[] }
  | { kind: "confirm"; action: "disable" | "regenerate" | "reenrol" };

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const text = codes.join("\n");
  return (
    <div className="space-y-4">
      <NoteBanner>
        Save these recovery codes somewhere safe. Each code works once if you
        lose access to your authenticator app. They will not be shown again.
      </NoteBanner>
      <ul className="grid max-w-md grid-cols-2 gap-2 rounded-xl border border-border bg-surface/60 p-4 font-mono text-sm text-navy">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={secondaryButton}
          onClick={() => {
            void navigator.clipboard
              .writeText(text)
              .then(() => toast.success("Copied", "Recovery codes copied."));
          }}
        >
          Copy codes
        </button>
        <button
          type="button"
          className={secondaryButton}
          onClick={() => {
            const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = "workvale-recovery-codes.txt";
            link.click();
            URL.revokeObjectURL(url);
          }}
        >
          Download
        </button>
        <button type="button" className={primaryButton} onClick={onDone}>
          I have saved them
        </button>
      </div>
    </div>
  );
}

function TwoStepVerificationCard() {
  const { session, applyUserProfile } = useCompanySession();
  const me = session?.user;
  const [mode, setMode] = useState<MfaMode>({ kind: "idle" });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const enabled = me?.mfaEnabled === true;
  const required = me?.mfaRequiredByOrganisation === true;
  const remaining = me?.mfaRecoveryCodesRemaining ?? 0;

  async function reloadMe() {
    try {
      applyUserProfile(await getAuthMe());
    } catch {
      // The panel still reflects the action that just succeeded.
    }
  }

  async function begin(currentCode?: string) {
    setBusy(true);
    try {
      const setup = await startMfaSetup(currentCode);
      setCode("");
      setMode({ kind: "setup", setup });
    } catch (error) {
      toast.error("Setup failed", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onConfirmSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await enableMfa(code.trim());
      setCode("");
      setMode({ kind: "codes", codes: result.recoveryCodes });
      toast.success("Two-step verification is on", "You will be asked for a code when you sign in.");
      await reloadMe();
    } catch (error) {
      toast.error("Code not accepted", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onConfirmAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode.kind !== "confirm") return;
    const value = code.trim();
    setBusy(true);
    try {
      if (mode.action === "disable") {
        await disableMfa(value);
        setMode({ kind: "idle" });
        toast.success("Two-step verification is off", "Only your password is needed to sign in.");
        await reloadMe();
      } else if (mode.action === "regenerate") {
        const result = await regenerateRecoveryCodes(value);
        setMode({ kind: "codes", codes: result.recoveryCodes });
        await reloadMe();
      } else {
        setBusy(false);
        await begin(value);
        return;
      }
      setCode("");
    } catch (error) {
      toast.error("Code not accepted", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={cardClass}>
      <SettingsPanelHeader
        title="Two-step verification"
        description="Add a second step to signing in with a code from an authenticator app such as Google Authenticator, Microsoft Authenticator or 1Password."
      />
      <SettingsPanelBody>
        {required && !enabled ? (
          <div className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-navy">
            Your company asks all staff to turn on two-step verification. Set it
            up below; it only takes a minute.
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              enabled ? "bg-primary/10 text-primary" : "bg-surface text-muted"
            }`}
          >
            {enabled ? "On" : "Off"}
          </span>
          {enabled ? (
            <span className="text-sm text-muted">
              {remaining} recovery code{remaining === 1 ? "" : "s"} left
            </span>
          ) : null}
        </div>

        {mode.kind === "setup" ? (
          <form onSubmit={onConfirmSetup} className="space-y-4">
            <ol className="list-decimal space-y-1 pl-5 text-sm text-navy">
              <li>Scan this QR code with your authenticator app.</li>
              <li>Enter the 6-digit code the app shows to finish.</li>
            </ol>
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL from the API */}
            <img
              src={mode.setup.qrCodeDataUrl}
              alt="Authenticator QR code"
              className="h-44 w-44 rounded-xl border border-border bg-white p-2"
            />
            <p className="text-xs text-muted">
              Can&apos;t scan? Enter this key manually:{" "}
              <span className="font-mono text-navy">{mode.setup.secret}</span>
            </p>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              className={codeInput}
              aria-label="Authenticator code"
            />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={primaryButton} disabled={busy || code.trim().length !== 6}>
                {busy ? "Checking…" : "Turn on"}
              </button>
              <button type="button" className={secondaryButton} disabled={busy} onClick={() => setMode({ kind: "idle" })}>
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {mode.kind === "codes" ? (
          <RecoveryCodes codes={mode.codes} onDone={() => setMode({ kind: "idle" })} />
        ) : null}

        {mode.kind === "confirm" ? (
          <form onSubmit={onConfirmAction} className="space-y-3">
            <p className="text-sm text-navy">
              {mode.action === "disable"
                ? "Enter a code from your authenticator app (or a recovery code) to turn off two-step verification."
                : mode.action === "regenerate"
                  ? "Enter a code from your authenticator app to create new recovery codes. Your old codes will stop working."
                  : "Enter a code from your current authenticator app to move to a new device."}
            </p>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="one-time-code"
              maxLength={20}
              placeholder="123456"
              className={codeInput}
              aria-label="Verification code"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className={mode.action === "disable" ? dangerButton : primaryButton}
                disabled={busy || code.trim().length < 6}
              >
                {busy ? "Checking…" : "Confirm"}
              </button>
              <button type="button" className={secondaryButton} disabled={busy} onClick={() => setMode({ kind: "idle" })}>
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {mode.kind === "idle" ? (
          <div className="flex flex-wrap gap-2">
            {enabled ? (
              <>
                <button type="button" className={secondaryButton} onClick={() => { setCode(""); setMode({ kind: "confirm", action: "regenerate" }); }}>
                  New recovery codes
                </button>
                <button type="button" className={secondaryButton} onClick={() => { setCode(""); setMode({ kind: "confirm", action: "reenrol" }); }}>
                  Move to a new device
                </button>
                {!required ? (
                  <button type="button" className={dangerButton} onClick={() => { setCode(""); setMode({ kind: "confirm", action: "disable" }); }}>
                    Turn off
                  </button>
                ) : null}
              </>
            ) : (
              <button type="button" className={primaryButton} disabled={busy} onClick={() => void begin()}>
                {busy ? "Starting…" : "Set up two-step verification"}
              </button>
            )}
          </div>
        ) : null}
      </SettingsPanelBody>
    </section>
  );
}

function SessionsCard() {
  const [sessions, setSessions] = useState<AuthSession[] | null>(null);
  const [history, setHistory] = useState<LoginHistoryEntry[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [active, recent] = await Promise.all([listAuthSessions(), getLoginHistory()]);
      setSessions(active.items);
      setHistory(recent.items);
    } catch (error) {
      toast.error("Unable to load sessions", error instanceof Error ? error.message : "Try again.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listAuthSessions(), getLoginHistory()])
      .then(([active, recent]) => {
        if (cancelled) return;
        setSessions(active.items);
        setHistory(recent.items);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(
          "Unable to load sessions",
          error instanceof Error ? error.message : "Try again.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function signOut(item: AuthSession) {
    setBusyId(item.id);
    try {
      const result = await revokeAuthSession(item.id);
      if (result.current) {
        await logoutRequest();
        window.location.assign("/login");
        return;
      }
      toast.success("Signed out", "That device has been signed out.");
      await load();
    } catch (error) {
      toast.error("Unable to sign out", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function signOutOthers() {
    setBusyId("others");
    try {
      const result = await revokeOtherAuthSessions();
      toast.success(
        "Other sessions signed out",
        result.revoked === 0 ? "No other devices were signed in." : `${result.revoked} device(s) signed out.`,
      );
      await load();
    } catch (error) {
      toast.error("Unable to sign out", error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusyId(null);
    }
  }

  const others = sessions?.filter((item) => !item.current).length ?? 0;

  return (
    <section className={cardClass}>
      <SettingsPanelHeader
        title="Where you're signed in"
        description="Devices and browsers currently signed in to your account. Sign out any you don't recognise."
      />
      <SettingsPanelBody>
        {sessions === null ? (
          <p className="text-sm text-muted">Loading sessions…</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {sessions.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-navy">
                    {describeDevice(item.userAgent)}
                    {item.current ? (
                      <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        This device
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted">
                    {item.location ? `${item.location} · ` : ""}
                    {item.ip ?? "Unknown IP"} · Signed in {formatDateTime(item.createdAt)} · Last active{" "}
                    {formatDateTime(item.lastUsedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  className={secondaryButton}
                  disabled={busyId !== null}
                  onClick={() => void signOut(item)}
                >
                  {busyId === item.id ? "Signing out…" : "Sign out"}
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className={secondaryButton}
          disabled={busyId !== null || others === 0}
          onClick={() => void signOutOthers()}
        >
          {busyId === "others" ? "Signing out…" : "Sign out all other sessions"}
        </button>

        <div>
          <p className="mb-3 text-sm font-semibold text-navy">Recent sign-ins</p>
          {history === null ? (
            <p className="text-sm text-muted">Loading history…</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-muted">No sign-ins recorded yet.</p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border">
              <DataTable
                caption="Recent sign-ins"
                rows={history}
                rowKey={(item) => item.id}
                density="compact"
                tableClassName="min-w-[620px]"
                columns={[
                  {
                    id: "signedIn",
                    header: "Signed in",
                    className: "text-navy",
                    cell: (item) => formatDateTime(item.signedInAt),
                  },
                  {
                    id: "device",
                    header: "Device",
                    className: "text-navy",
                    cell: (item) => describeDevice(item.userAgent),
                  },
                  {
                    id: "location",
                    header: "Location",
                    className: "text-muted",
                    cell: (item) => item.location ?? "—",
                  },
                  {
                    id: "ip",
                    header: "IP address",
                    className: "text-muted",
                    cell: (item) => item.ip ?? "—",
                  },
                  {
                    id: "mfa",
                    header: "Two-step",
                    className: "text-muted",
                    cell: (item) => (item.mfaVerified ? "Yes" : "No"),
                  },
                  {
                    id: "status",
                    header: "Status",
                    className: "text-muted",
                    cell: (item) =>
                      item.current
                        ? "This device"
                        : item.active
                          ? "Active"
                          : endedReasonLabel(item.endedReason),
                  },
                ]}
              />
            </div>
          )}
        </div>
      </SettingsPanelBody>
    </section>
  );
}

export function AccountSecurityPanel() {
  return (
    <div className="space-y-6">
      <TwoStepVerificationCard />
      <SessionsCard />
    </div>
  );
}
