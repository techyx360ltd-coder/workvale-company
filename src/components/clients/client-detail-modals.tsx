"use client";

import { FormEvent, useState } from "react";
import { addClientContact, updateClient } from "@/lib/api";
import { toast } from "@/lib/toast";

export function EditClientModal({
  clientId,
  initial,
  onClose,
  onSaved,
}: {
  clientId: string;
  initial: {
    name: string;
    industry: string;
    registrationNumber: string;
    billingAddress: string;
    operationalAddress: string;
    notes: string;
  };
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("Name required", "Enter the client company name.");
      return;
    }
    setSaving(true);
    try {
      await updateClient(clientId, {
        name: form.name.trim(),
        industry: form.industry.trim() || undefined,
        registrationNumber: form.registrationNumber.trim() || undefined,
        billingAddress: form.billingAddress.trim() || undefined,
        operationalAddress: form.operationalAddress.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });
      toast.success("Client updated", form.name.trim());
      onSaved();
      onClose();
    } catch (err) {
      toast.error(
        "Unable to update client",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit client company"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-xl rounded-2xl border border-border bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-border px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-navy">
              Edit client company
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              Update company details, addresses, and notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm font-medium text-muted hover:bg-surface hover:text-navy"
          >
            Close
          </button>
        </div>
        <div className="space-y-4 px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <ModalField
              label="Company name"
              required
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
            />
            <ModalField
              label="Industry"
              value={form.industry}
              onChange={(v) => setForm({ ...form, industry: v })}
            />
          </div>
          <ModalField
            label="Registration number"
            value={form.registrationNumber}
            onChange={(v) => setForm({ ...form, registrationNumber: v })}
          />
          <ModalField
            label="Billing address"
            value={form.billingAddress}
            onChange={(v) => setForm({ ...form, billingAddress: v })}
          />
          <ModalField
            label="Operational address"
            value={form.operationalAddress}
            onChange={(v) => setForm({ ...form, operationalAddress: v })}
          />
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-navy">
              Notes
            </span>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-navy outline-none focus:border-primary focus:bg-white"
            />
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AddClientContactModal({
  clientId,
  onClose,
  onAdded,
}: {
  clientId: string;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [isSupervisor, setIsSupervisor] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      toast.error("Name required", "Enter both first name and last name.");
      return;
    }
    setSaving(true);
    try {
      await addClientContact(clientId, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        title: title.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        isPrimary,
        isSupervisor,
      });
      toast.success(
        "Contact added",
        `${firstName.trim()} ${lastName.trim()}`,
      );
      onAdded();
      onClose();
    } catch (err) {
      toast.error(
        "Unable to add contact",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add client contact"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-lg rounded-2xl border border-border bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-border px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-navy">Add contact</h2>
            <p className="mt-0.5 text-sm text-muted">
              Add a primary contact or site supervisor for this client.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm font-medium text-muted hover:bg-surface hover:text-navy"
          >
            Close
          </button>
        </div>
        <div className="space-y-4 px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <ModalField
              label="First name"
              required
              value={firstName}
              onChange={setFirstName}
            />
            <ModalField
              label="Last name"
              required
              value={lastName}
              onChange={setLastName}
            />
          </div>
          <ModalField label="Job title" value={title} onChange={setTitle} />
          <div className="grid gap-4 sm:grid-cols-2">
            <ModalField
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
            />
            <ModalField label="Phone" value={phone} onChange={setPhone} />
          </div>
          <div className="flex flex-wrap gap-5 pt-1 text-sm text-navy">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Primary contact
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isSupervisor}
                onChange={(e) => setIsSupervisor(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Site supervisor
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? "Adding…" : "Add contact"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ModalField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-navy">
        {label}
      </span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-navy outline-none focus:border-primary focus:bg-white"
      />
    </label>
  );
}
