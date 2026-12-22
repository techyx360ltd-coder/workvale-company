"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/modal";
import type { PipelineStage } from "@/lib/demo-vacancies";

/** What the candidate is told for each stage; Applied sends nothing. */
const STAGE_EMAIL_SUMMARY: Partial<Record<PipelineStage, string>> = {
  Screening: "their application is now being reviewed",
  Interview: "they have been shortlisted for an interview and the team will be in touch",
  Offer: "you would like to make them an offer and will share the details",
  Hired: "their appointment is confirmed and you will contact them about onboarding",
  Rejected: "you will not be moving forward with their application",
};

export type StageChangeRequest = {
  candidateName: string;
  email?: string | null;
  toStage: PipelineStage;
};

export function StageChangeDialog({
  request,
  busy,
  onConfirm,
  onCancel,
}: {
  request: StageChangeRequest;
  busy: boolean;
  onConfirm: (notifyCandidate: boolean) => void;
  onCancel: () => void;
}) {
  const { candidateName, email, toStage } = request;
  const rejecting = toStage === "Rejected";
  const summary = STAGE_EMAIL_SUMMARY[toStage];
  const canEmail = Boolean(summary && email);
  const [notify, setNotify] = useState(canEmail && !rejecting);
  const firstName = candidateName.trim().split(/\s+/)[0] || candidateName;

  return (
    <ConfirmDialog
      title={rejecting ? `Reject ${candidateName}?` : `Move ${candidateName} to ${toStage}?`}
      description={
        rejecting
          ? "They will be moved out of the active pipeline."
          : `The candidate's stage will change to ${toStage}.`
      }
      confirmLabel={
        rejecting
          ? notify
            ? "Reject and notify"
            : "Reject"
          : notify
            ? "Move and notify"
            : `Move to ${toStage}`
      }
      tone={rejecting ? "danger" : "primary"}
      busy={busy}
      busyLabel="Updating…"
      onConfirm={() => onConfirm(canEmail && notify)}
      onCancel={onCancel}
    >
      {summary ? (
        canEmail ? (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface/50 px-3 py-3">
            <input
              type="checkbox"
              checked={notify}
              onChange={(event) => setNotify(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
            />
            <span className="text-sm">
              <span className="block font-semibold text-navy">
                Notify candidate by email
              </span>
              <span className="mt-0.5 block text-muted">
                {firstName} will get an email at {email} saying {summary}.
              </span>
            </span>
          </label>
        ) : (
          <p className="rounded-xl border border-border bg-surface/50 px-3 py-3 text-sm text-muted">
            No email address on file, so {firstName} will not be notified. Add
            one in the candidate details to send updates.
          </p>
        )
      ) : null}
    </ConfirmDialog>
  );
}
