"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { FieldTextarea } from "@/components/clients/form-fields";
import type { LeaveInformationRequest, LeaveRequest } from "@/lib/demo-leave";
import { postLeaveInformationRequest } from "@/lib/api";
import {
  defaultLeaveInformationMessage,
  sendLeaveInformationRequest,
} from "@/lib/leave-information";
import { toast } from "@/lib/toast";

type RequestLeaveInformationModalProps = {
  request: LeaveRequest;
  onClose: () => void;
  onSent: (entry: LeaveInformationRequest) => void;
};

export function RequestLeaveInformationModal({
  request,
  onClose,
  onSent,
}: RequestLeaveInformationModalProps) {
  const [message, setMessage] = useState(() =>
    defaultLeaveInformationMessage(request),
  );
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  useEffect(() => {
    setMessage(defaultLeaveInformationMessage(request));
    setConversationId(null);
  }, [request]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const body = message.trim();
    if (!body || sending) return;

    setSending(true);
    try {
      const result = await sendLeaveInformationRequest(request, body);
      const saved = await postLeaveInformationRequest(request.id, {
        message: body,
        conversationId: result.conversationId,
      });
      const latest = saved.informationRequests?.[0];
      const entry: LeaveInformationRequest = latest
        ? {
            id: latest.id,
            sentAt: latest.sentAt,
            sentAtLabel: latest.sentAtLabel,
            message: latest.message,
            sentBy: latest.sentBy,
            conversationId: latest.conversationId,
          }
        : {
            id: `lir-${Date.now()}`,
            sentAt: new Date().toISOString(),
            sentAtLabel: new Date().toLocaleString(),
            message: body,
            sentBy: "You",
            conversationId: result.conversationId,
          };
      setConversationId(result.conversationId);
      onSent(entry);
      toast.success(
        "Information request sent",
        `${result.recipientName} will see this in Messages.`,
      );
    } catch (error) {
      toast.error(
        "Could not send request",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-navy/40 animate-fade-in"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_20px_50px_rgba(5,28,61,0.2)] animate-soft-scale">
        <div className="border-b border-border px-6 py-5">
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">
            Request information
          </p>
          <h3 className="mt-1 text-lg font-semibold text-navy">
            {request.reference}
          </h3>
          <p className="mt-1 text-sm text-muted">
            Sends a direct message to {request.employeeName} with your questions
            about this leave request.
          </p>
        </div>

        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-5"
        >
          <FieldTextarea
            id="leave-info-request-message"
            label="Message"
            value={message}
            onChange={setMessage}
            placeholder="Describe what you need from the employee…"
          />

          <p className="mt-2 text-xs text-muted">
            The leave reference and dates are included so the employee knows
            which request you mean. They can reply in Messages.
          </p>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
            {conversationId ? (
              <Link
                href={`/messages?conversation=${conversationId}`}
                className="rounded-xl border border-border px-4 py-2.5 text-center text-sm font-semibold text-navy hover:bg-surface"
              >
                Open in Messages
              </Link>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
            >
              {conversationId ? "Done" : "Cancel"}
            </button>
            {!conversationId ? (
              <button
                type="submit"
                disabled={sending || !message.trim()}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {sending ? "Sending…" : "Send message"}
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}