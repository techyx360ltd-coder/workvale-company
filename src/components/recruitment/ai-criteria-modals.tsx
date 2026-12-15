"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  getCompanyAiCriteria,
  getVacancyAiCriteria,
  resetVacancyAiCriteria,
  updateCompanyAiCriteria,
  updateVacancyAiCriteria,
  type ApiAiModeOption,
  type ApiAiSignalDefinition,
  type ApiAiSignalId,
  type ApiAiVacancySignalMode,
  type ApiCompanyAiCriteria,
  type ApiVacancySignalOverride,
} from "@/lib/api";
import { toast } from "@/lib/toast";

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  wide,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-navy/40 animate-fade-in"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        className={`relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale ${
          wide ? "max-w-3xl" : "max-w-2xl"
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-5">
          <div>
            <h3 className="text-lg font-semibold text-navy">{title}</h3>
            <p className="mt-1 text-sm text-muted">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-navy"
            aria-label="Close"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

function keywordsToText(values: string[]) {
  return values.join(", ");
}

function textToKeywords(value: string) {
  return value
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
}

function fieldClass() {
  return "mt-1 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
}

function SignalEditor({
  signal,
  modeOptions,
  onChange,
}: {
  signal: ApiAiSignalDefinition;
  modeOptions: ApiAiModeOption[];
  onChange: (next: ApiAiSignalDefinition) => void;
}) {
  return (
    <article className="rounded-xl border border-border bg-surface/40 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-navy">{signal.label}</p>
          <p className="mt-1 text-xs text-muted">{signal.description}</p>
        </div>
        <select
          className="h-10 rounded-xl border border-border bg-white px-3 text-sm text-navy"
          value={signal.mode}
          onChange={(event) =>
            onChange({
              ...signal,
              mode: event.target.value as ApiAiSignalDefinition["mode"],
            })
          }
        >
          {modeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-muted">
          Vacancy keywords (auto)
          <input
            className={fieldClass()}
            value={keywordsToText(signal.vacancyKeywords)}
            onChange={(event) =>
              onChange({
                ...signal,
                vacancyKeywords: textToKeywords(event.target.value),
              })
            }
            placeholder="night, nights"
          />
        </label>
        <label className="block text-xs font-semibold text-muted">
          Candidate keywords
          <input
            className={fieldClass()}
            value={keywordsToText(signal.candidateKeywords)}
            onChange={(event) =>
              onChange({
                ...signal,
                candidateKeywords: textToKeywords(event.target.value),
              })
            }
            placeholder="night shift, available"
          />
        </label>
        <label className="block text-xs font-semibold text-muted">
          Refuse keywords (hard fail)
          <input
            className={fieldClass()}
            value={keywordsToText(signal.refuseKeywords)}
            onChange={(event) =>
              onChange({
                ...signal,
                refuseKeywords: textToKeywords(event.target.value),
              })
            }
            placeholder="no night, day only"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-semibold text-muted">
            Match bonus
            <input
              type="number"
              min={0}
              max={40}
              className={fieldClass()}
              value={signal.matchBonus}
              onChange={(event) =>
                onChange({
                  ...signal,
                  matchBonus: Number(event.target.value) || 0,
                })
              }
            />
          </label>
          <label className="block text-xs font-semibold text-muted">
            Miss penalty
            <input
              type="number"
              min={0}
              max={40}
              className={fieldClass()}
              value={signal.missPenalty}
              onChange={(event) =>
                onChange({
                  ...signal,
                  missPenalty: Number(event.target.value) || 0,
                })
              }
            />
          </label>
        </div>
        <label className="block text-xs font-semibold text-muted sm:col-span-2">
          Gap question
          <input
            className={fieldClass()}
            value={signal.question}
            onChange={(event) =>
              onChange({ ...signal, question: event.target.value })
            }
          />
        </label>
      </div>
    </article>
  );
}

export function CompanyCriteriaModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved?: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [criteria, setCriteria] = useState<ApiCompanyAiCriteria | null>(null);
  const [defaults, setDefaults] = useState<ApiCompanyAiCriteria | null>(null);
  const [modeOptions, setModeOptions] = useState<ApiAiModeOption[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await getCompanyAiCriteria();
        if (cancelled) return;
        setCriteria(data.criteria);
        setDefaults(data.defaults);
        setModeOptions(data.modeOptions);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load criteria",
            error instanceof Error ? error.message : "Please try again.",
          );
          onClose();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [onClose]);

  async function save() {
    if (!criteria) return;
    setSaving(true);
    try {
      const data = await updateCompanyAiCriteria({
        baseScore: criteria.baseScore,
        signals: criteria.signals,
      });
      setCriteria(data.criteria);
      toast.success(
        "Company criteria saved",
        "New scoring runs will use these defaults.",
      );
      onSaved?.();
      onClose();
    } catch (error) {
      toast.error(
        "Unable to save",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      wide
      title="Company scoring criteria"
      subtitle="Defaults for every vacancy. Each vacancy can still override individual signals."
      onClose={onClose}
    >
      {loading || !criteria ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : (
        <div className="space-y-4">
          <label className="block text-sm font-medium text-navy">
            Base score
            <input
              type="number"
              min={0}
              max={90}
              className={fieldClass()}
              value={criteria.baseScore}
              onChange={(event) =>
                setCriteria({
                  ...criteria,
                  baseScore: Number(event.target.value) || 0,
                })
              }
            />
            <span className="mt-1 block text-xs font-normal text-muted">
              Starting score before bonuses and penalties.
            </span>
          </label>
          <div className="space-y-3">
            {criteria.signals.map((signal, index) => (
              <SignalEditor
                key={signal.id}
                signal={signal}
                modeOptions={modeOptions}
                onChange={(next) => {
                  const signals = [...criteria.signals];
                  signals[index] = next;
                  setCriteria({ ...criteria, signals });
                }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => void save()}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save company defaults"}
            </button>
            {defaults ? (
              <button
                type="button"
                onClick={() => setCriteria(defaults)}
                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
              >
                Reset to product defaults
              </button>
            ) : null}
          </div>
        </div>
      )}
    </ModalShell>
  );
}

export function VacancyCriteriaModal({
  vacancyId,
  onClose,
  onSaved,
}: {
  vacancyId: string;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState<ApiCompanyAiCriteria | null>(null);
  const [modes, setModes] = useState<
    Record<ApiAiSignalId, ApiAiVacancySignalMode>
  >({} as Record<ApiAiSignalId, ApiAiVacancySignalMode>);
  const [modeOptions, setModeOptions] = useState<ApiAiModeOption[]>([]);
  const [active, setActive] = useState<
    { id: string; label: string; mode: string }[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await getVacancyAiCriteria(vacancyId);
        if (cancelled) return;
        setTitle(data.vacancyTitle);
        setCompany(data.company);
        setModeOptions(data.modeOptions);
        setActive(data.resolved.active);
        const next = {} as Record<ApiAiSignalId, ApiAiVacancySignalMode>;
        for (const signal of data.company.signals) {
          const override = data.override.signals.find(
            (row) => row.id === signal.id,
          );
          next[signal.id] = override?.mode ?? "inherit";
        }
        setModes(next);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            "Unable to load vacancy criteria",
            error instanceof Error ? error.message : "Please try again.",
          );
          onClose();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [vacancyId, onClose]);

  async function save() {
    if (!company) return;
    setSaving(true);
    try {
      const signals: ApiVacancySignalOverride[] = company.signals
        .map((signal) => ({
          id: signal.id,
          mode: modes[signal.id] ?? "inherit",
        }))
        .filter((row) => row.mode !== "inherit");
      const data = await updateVacancyAiCriteria(vacancyId, {
        inheritCompany: true,
        signals,
      });
      setActive(data.resolved.active);
      toast.success(
        "Vacancy criteria saved",
        "Run scoring again to refresh the shortlist.",
      );
      onSaved?.();
      onClose();
    } catch (error) {
      toast.error(
        "Unable to save",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    setSaving(true);
    try {
      const data = await resetVacancyAiCriteria(vacancyId);
      const next = {} as Record<ApiAiSignalId, ApiAiVacancySignalMode>;
      for (const signal of data.company.signals) {
        next[signal.id] = "inherit";
      }
      setModes(next);
      setActive(data.resolved.active);
      toast.success("Overrides cleared", "This vacancy uses company defaults.");
      onSaved?.();
    } catch (error) {
      toast.error(
        "Unable to reset",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      wide
      title="Vacancy scoring criteria"
      subtitle={
        title
          ? `Overrides for ${title}. Inherit uses the company default for that signal.`
          : "Per-vacancy overrides on top of company defaults."
      }
      onClose={onClose}
    >
      {loading || !company ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : (
        <div className="space-y-4">
          {active.length > 0 ? (
            <div className="rounded-xl border border-border bg-surface/50 px-4 py-3">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Currently active on this vacancy
              </p>
              <p className="mt-2 text-sm text-navy">
                {active.map((row) => row.label).join(" · ")}
              </p>
            </div>
          ) : null}
          <div className="space-y-3">
            {company.signals.map((signal) => (
              <div
                key={signal.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-navy">{signal.label}</p>
                  <p className="text-xs text-muted">
                    Company default: {signal.mode.replaceAll("_", " ")}
                  </p>
                </div>
                <select
                  className="h-10 rounded-xl border border-border bg-white px-3 text-sm text-navy"
                  value={modes[signal.id] ?? "inherit"}
                  onChange={(event) =>
                    setModes((prev) => ({
                      ...prev,
                      [signal.id]: event.target
                        .value as ApiAiVacancySignalMode,
                    }))
                  }
                >
                  {modeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => void save()}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save vacancy overrides"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void reset()}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-50"
            >
              Clear overrides
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}
