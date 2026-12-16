"use client";

import { useEffect, useState } from "react";
import {
  createOrganisationApiKey,
  createOrganisationWebhook,
  deleteOrganisationWebhook,
  getDeveloperCatalog,
  listOrganisationApiKeys,
  listOrganisationWebhooks,
  listWebhookDeliveries,
  retryWebhookDelivery,
  revokeOrganisationApiKey,
  rotateOrganisationWebhookSecret,
  testOrganisationWebhook,
  updateOrganisationWebhook,
  type ApiDeveloperCatalog,
  type ApiOrganisationApiKey,
  type ApiOrganisationWebhook,
  type ApiWebhookDelivery,
} from "@/lib/api";
import { toast } from "@/lib/toast";

type Tab = "keys" | "webhooks" | "history";

export function DeveloperAccessWizard({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("keys");
  const [catalog, setCatalog] = useState<ApiDeveloperCatalog | null>(null);
  const [keys, setKeys] = useState<ApiOrganisationApiKey[]>([]);
  const [webhooks, setWebhooks] = useState<ApiOrganisationWebhook[]>([]);
  const [deliveries, setDeliveries] = useState<ApiWebhookDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [revealedLabel, setRevealedLabel] = useState("");

  const [keyName, setKeyName] = useState("Partner integration");
  const [keyScopes, setKeyScopes] = useState<string[]>([]);

  const [hookName, setHookName] = useState("Outbound webhook");
  const [hookUrl, setHookUrl] = useState("");
  const [hookEvents, setHookEvents] = useState<string[]>([]);
  const [editingHookId, setEditingHookId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [nextCatalog, nextKeys, nextHooks, nextDeliveries] =
          await Promise.all([
            getDeveloperCatalog(),
            listOrganisationApiKeys(),
            listOrganisationWebhooks(),
            listWebhookDeliveries(),
          ]);
        if (cancelled) return;
        setCatalog(nextCatalog);
        setKeys(nextKeys);
        setWebhooks(nextHooks);
        setDeliveries(nextDeliveries);
        setKeyScopes(nextCatalog.scopes.map((item) => item.id));
        setHookEvents(nextCatalog.events.map((item) => item.id));
      } catch (error) {
        if (cancelled) return;
        toast.error(
          "Unable to open developer tools",
          error instanceof Error ? error.message : "Please try again.",
        );
        onClose();
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [onClose]);

  function toggleValue(
    list: string[],
    value: string,
    setter: (next: string[]) => void,
  ) {
    setter(
      list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value],
    );
  }

  async function refreshKeys() {
    setKeys(await listOrganisationApiKeys());
  }

  async function refreshHooks() {
    setWebhooks(await listOrganisationWebhooks());
  }

  async function refreshDeliveries() {
    setDeliveries(await listWebhookDeliveries());
  }

  async function onCreateKey() {
    if (!keyName.trim() || keyScopes.length === 0) {
      toast.error("Missing details", "Add a name and at least one permission.");
      return;
    }
    setBusy(true);
    try {
      const created = await createOrganisationApiKey({
        name: keyName.trim(),
        scopes: keyScopes,
      });
      setRevealedSecret(created.secret ?? null);
      setRevealedLabel("API key");
      await refreshKeys();
      toast.success("API key created", "Copy it now — it will not be shown again.");
    } catch (error) {
      toast.error(
        "Could not create key",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onRevokeKey(id: string) {
    setBusy(true);
    try {
      await revokeOrganisationApiKey(id);
      await refreshKeys();
      toast.success("API key revoked", "It can no longer be used.");
    } catch (error) {
      toast.error(
        "Revoke failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onSaveWebhook() {
    if (!hookUrl.trim() || hookEvents.length === 0) {
      toast.error("Missing details", "Add a URL and at least one event.");
      return;
    }
    setBusy(true);
    try {
      if (editingHookId) {
        await updateOrganisationWebhook(editingHookId, {
          name: hookName.trim() || "Outbound webhook",
          url: hookUrl.trim(),
          events: hookEvents,
          isActive: true,
        });
        toast.success("Webhook updated", "Events will use the new settings.");
      } else {
        const created = await createOrganisationWebhook({
          name: hookName.trim() || "Outbound webhook",
          url: hookUrl.trim(),
          events: hookEvents,
          isActive: true,
        });
        setRevealedSecret(created.signingSecret ?? null);
        setRevealedLabel("Signing secret");
        toast.success(
          "Webhook added",
          "Copy the signing secret now — it will not be shown again.",
        );
      }
      setEditingHookId(null);
      setHookUrl("");
      setHookName("Outbound webhook");
      await refreshHooks();
    } catch (error) {
      toast.error(
        "Webhook save failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  function startEditHook(hook: ApiOrganisationWebhook) {
    setEditingHookId(hook.id);
    setHookName(hook.name);
    setHookUrl(hook.url);
    setHookEvents([...hook.events]);
    setTab("webhooks");
  }

  async function onRotateSecret(id: string) {
    setBusy(true);
    try {
      const rotated = await rotateOrganisationWebhookSecret(id);
      setRevealedSecret(rotated.signingSecret ?? null);
      setRevealedLabel("Signing secret");
      await refreshHooks();
      toast.success("Secret rotated", "Copy the new secret now.");
    } catch (error) {
      toast.error(
        "Rotate failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onTestHook(id: string) {
    setBusy(true);
    try {
      await testOrganisationWebhook(id);
      await refreshDeliveries();
      toast.success("Test sent", "Check delivery history for the result.");
      setTab("history");
    } catch (error) {
      toast.error(
        "Test failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteHook(id: string) {
    setBusy(true);
    try {
      await deleteOrganisationWebhook(id);
      if (editingHookId === id) setEditingHookId(null);
      await refreshHooks();
      toast.success("Webhook removed", "No more events will be sent there.");
    } catch (error) {
      toast.error(
        "Delete failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onRetry(id: string) {
    setBusy(true);
    try {
      await retryWebhookDelivery(id);
      await refreshDeliveries();
      toast.success("Retry queued", "Check the status in a moment.");
    } catch (error) {
      toast.error(
        "Retry failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <button
        type="button"
        aria-label="Close developer tools"
        className="absolute inset-0 bg-navy/40 animate-drawer-backdrop-in"
        onClick={onClose}
      />
      <aside className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-[-12px_0_40px_rgba(5,28,61,0.12)] animate-drawer-in-right">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-navy">
              API keys & Webhooks
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              Connect your own tools safely
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted hover:bg-surface hover:text-navy"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden>
              <path
                d="M5 5l10 10M15 5 5 15"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex gap-1 border-b border-border px-5 pt-3">
          {(
            [
              ["keys", "API keys"],
              ["webhooks", "Webhooks"],
              ["history", "History"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`rounded-t-xl px-3 py-2 text-sm font-semibold transition ${
                tab === value
                  ? "bg-surface text-navy"
                  : "text-muted hover:text-navy"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {loading ? (
            <p className="text-sm text-muted">Loading…</p>
          ) : (
            <>
              {revealedSecret ? (
                <div className="rounded-2xl border border-primary/30 bg-primary-soft/40 px-4 py-3">
                  <p className="text-sm font-semibold text-navy">
                    Copy your {revealedLabel}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    This is shown once. Store it somewhere safe.
                  </p>
                  <code className="mt-2 block break-all rounded-xl bg-white px-3 py-2 text-xs text-navy">
                    {revealedSecret}
                  </code>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(revealedSecret);
                        toast.success("Copied", revealedLabel);
                      }}
                      className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevealedSecret(null)}
                      className="rounded-xl border border-border px-3 py-2 text-xs font-semibold text-navy hover:bg-surface"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ) : null}

              {tab === "keys" ? (
                <div className="space-y-5">
                  <div className="space-y-3 rounded-2xl border border-border p-4">
                    <p className="text-sm font-semibold text-navy">
                      Create an API key
                    </p>
                    <label className="block text-xs font-medium text-muted">
                      Name
                      <input
                        value={keyName}
                        onChange={(event) => setKeyName(event.target.value)}
                        className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm text-navy"
                      />
                    </label>
                    <div className="space-y-2">
                      {(catalog?.scopes ?? []).map((scope) => (
                        <label
                          key={scope.id}
                          className="flex cursor-pointer items-start gap-3 rounded-xl border border-border px-3 py-2.5 hover:bg-surface/60"
                        >
                          <input
                            type="checkbox"
                            checked={keyScopes.includes(scope.id)}
                            onChange={() =>
                              toggleValue(keyScopes, scope.id, setKeyScopes)
                            }
                            className="mt-1 h-4 w-4 rounded border-border text-primary"
                          />
                          <span>
                            <span className="block text-sm font-semibold text-navy">
                              {scope.label}
                            </span>
                            <span className="block text-xs text-muted">
                              {scope.description}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onCreateKey()}
                      className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                    >
                      Create key
                    </button>
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-navy">Your keys</p>
                    {keys.length === 0 ? (
                      <p className="text-sm text-muted">No keys yet.</p>
                    ) : (
                      keys.map((key) => (
                        <div
                          key={key.id}
                          className="rounded-2xl border border-border px-4 py-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold text-navy">{key.name}</p>
                              <p className="mt-0.5 text-xs text-muted">
                                {key.keyPrefix}… · {key.status}
                                {key.lastUsedAt
                                  ? ` · last used ${new Date(key.lastUsedAt).toLocaleString()}`
                                  : ""}
                              </p>
                              <p className="mt-1 text-xs text-muted">
                                {key.scopes.join(", ")}
                              </p>
                            </div>
                            {!key.revokedAt ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void onRevokeKey(key.id)}
                                className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-danger hover:bg-[#fdecee] disabled:opacity-60"
                              >
                                Revoke
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}

              {tab === "webhooks" ? (
                <div className="space-y-5">
                  <div className="space-y-3 rounded-2xl border border-border p-4">
                    <p className="text-sm font-semibold text-navy">
                      {editingHookId ? "Edit webhook" : "Add a webhook"}
                    </p>
                    <label className="block text-xs font-medium text-muted">
                      Name
                      <input
                        value={hookName}
                        onChange={(event) => setHookName(event.target.value)}
                        className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm text-navy"
                      />
                    </label>
                    <label className="block text-xs font-medium text-muted">
                      Your URL
                      <input
                        value={hookUrl}
                        onChange={(event) => setHookUrl(event.target.value)}
                        placeholder="https://example.com/workvale-events"
                        className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm text-navy"
                      />
                    </label>
                    <div className="space-y-2">
                      {(catalog?.events ?? []).map((event) => (
                        <label
                          key={event.id}
                          className="flex cursor-pointer items-center gap-3 rounded-xl border border-border px-3 py-2.5 hover:bg-surface/60"
                        >
                          <input
                            type="checkbox"
                            checked={hookEvents.includes(event.id)}
                            onChange={() =>
                              toggleValue(hookEvents, event.id, setHookEvents)
                            }
                            className="h-4 w-4 rounded border-border text-primary"
                          />
                          <span className="text-sm font-semibold text-navy">
                            {event.label}
                          </span>
                        </label>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onSaveWebhook()}
                        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                      >
                        {editingHookId ? "Save changes" : "Add webhook"}
                      </button>
                      {editingHookId ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHookId(null);
                            setHookUrl("");
                            setHookName("Outbound webhook");
                          }}
                          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                        >
                          Cancel
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-navy">
                      Your webhooks
                    </p>
                    {webhooks.length === 0 ? (
                      <p className="text-sm text-muted">No webhooks yet.</p>
                    ) : (
                      webhooks.map((hook) => (
                        <div
                          key={hook.id}
                          className="space-y-2 rounded-2xl border border-border px-4 py-3"
                        >
                          <p className="font-semibold text-navy">{hook.name}</p>
                          <p className="break-all text-xs text-muted">
                            {hook.url}
                          </p>
                          <p className="text-xs text-muted">
                            Secret {hook.secretPrefix}… ·{" "}
                            {hook.events.length} events ·{" "}
                            {hook.isActive ? "Active" : "Paused"}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => startEditHook(hook)}
                              className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-60"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void onTestHook(hook.id)}
                              className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-60"
                            >
                              Send test
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void onRotateSecret(hook.id)}
                              className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-60"
                            >
                              New secret
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void onDeleteHook(hook.id)}
                              className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-danger hover:bg-[#fdecee] disabled:opacity-60"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}

              {tab === "history" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-navy">
                      Delivery history
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void refreshDeliveries()}
                      className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-60"
                    >
                      Refresh
                    </button>
                  </div>
                  {deliveries.length === 0 ? (
                    <p className="text-sm text-muted">No deliveries yet.</p>
                  ) : (
                    deliveries.map((row) => (
                      <div
                        key={row.id}
                        className="rounded-2xl border border-border px-4 py-3"
                      >
                        <p className="font-semibold text-navy">
                          {row.eventLabel}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {row.status} · {row.attempts} attempt
                          {row.attempts === 1 ? "" : "s"} ·{" "}
                          {new Date(row.createdAt).toLocaleString()}
                          {row.lastResponseCode
                            ? ` · HTTP ${row.lastResponseCode}`
                            : ""}
                        </p>
                        {row.lastError ? (
                          <p className="mt-1 text-xs text-warning">
                            {row.lastError}
                          </p>
                        ) : null}
                        {row.status === "failed" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onRetry(row.id)}
                            className="mt-2 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface disabled:opacity-60"
                          >
                            Try again
                          </button>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              ) : null}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
