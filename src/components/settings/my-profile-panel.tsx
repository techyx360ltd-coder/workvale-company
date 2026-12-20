"use client";

import { useEffect, useState } from "react";
import {
  FieldInput,
  FieldSelect,
} from "@/components/clients/form-fields";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import {
  NoteBanner,
  SettingsActions,
  SettingsPanelBody,
  SettingsPanelHeader,
} from "@/components/settings/settings-ui";
import {
  citiesForNigeriaState,
  locationCountryOptions,
  nigeriaStateOptions,
} from "@/lib/add-location-options";
import { updateAuthProfile } from "@/lib/api";
import { uploadUserAvatar, uploadUserSignature } from "@/lib/cloudinary-upload";
import { toast } from "@/lib/toast";

type ProfileForm = {
  firstName: string;
  lastName: string;
  phone: string;
  jobTitle: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  signatureUrl: string;
  avatarUrl: string;
};

const emptyForm: ProfileForm = {
  firstName: "",
  lastName: "",
  phone: "",
  jobTitle: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  country: "Nigeria",
  postalCode: "",
  signatureUrl: "",
  avatarUrl: "",
};

function formFromUser(user: {
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postalCode?: string | null;
  signatureUrl?: string | null;
  avatarUrl?: string | null;
}): ProfileForm {
  return {
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
    phone: user.phone ?? "",
    jobTitle: user.jobTitle ?? "",
    addressLine1: user.addressLine1 ?? "",
    addressLine2: user.addressLine2 ?? "",
    city: user.city ?? "",
    state: user.state ?? "",
    country: user.country ?? "Nigeria",
    postalCode: user.postalCode ?? "",
    signatureUrl: user.signatureUrl ?? "",
    avatarUrl: user.avatarUrl ?? "",
  };
}

export function MyProfilePanel() {
  const { session, loading, applyUserProfile } = useCompanySession();
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [saved, setSaved] = useState<ProfileForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [signatureUploading, setSignatureUploading] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  useEffect(() => {
    if (!session?.user) return;
    const next = formFromUser(session.user);
    setForm(next);
    setSaved(next);
  }, [session?.user]);

  const canEditName = Boolean(
    session?.user.isPlatformUser ||
      session?.user.roles?.includes("company_admin") ||
      session?.user.permissions?.includes("users.update"),
  );

  const isNigeria = form.country === "Nigeria";
  const cityOptions = isNigeria ? citiesForNigeriaState(form.state) : [];

  async function onAvatarSelected(file: File | undefined) {
    if (!file) return;
    setAvatarUploading(true);
    try {
      const uploaded = await uploadUserAvatar(file);
      setForm((prev) => ({ ...prev, avatarUrl: uploaded.url }));
      toast.success(
        "Photo uploaded",
        "Save your profile to update your profile picture.",
      );
    } catch (error: unknown) {
      toast.error(
        "Photo upload failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setAvatarUploading(false);
    }
  }

  async function onSignatureSelected(file: File | undefined) {
    if (!file) return;
    setSignatureUploading(true);
    try {
      const uploaded = await uploadUserSignature(file);
      setForm((prev) => ({ ...prev, signatureUrl: uploaded.url }));
      toast.success(
        "Signature uploaded",
        "Save your profile to keep this signature for approvals and invoices.",
      );
    } catch (error: unknown) {
      toast.error(
        "Signature upload failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSignatureUploading(false);
    }
  }

  function onSave() {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error("Missing details", "First name and last name are required.");
      return;
    }

    setSaving(true);
    void updateAuthProfile({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: form.phone.trim() || null,
      jobTitle: form.jobTitle.trim() || null,
      addressLine1: form.addressLine1.trim() || null,
      addressLine2: form.addressLine2.trim() || null,
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      country: form.country.trim() || null,
      postalCode: form.postalCode.trim() || null,
      signatureUrl: form.signatureUrl.trim() || null,
      avatarUrl: form.avatarUrl.trim() || null,
    })
      .then((user) => {
        const next = formFromUser(user);
        setForm(next);
        setSaved(next);
        applyUserProfile(user);
        toast.success("Profile updated", "Your account details have been saved.");
      })
      .catch((error: unknown) => {
        toast.error(
          "Unable to save",
          error instanceof Error ? error.message : "Please try again.",
        );
      })
      .finally(() => setSaving(false));
  }

  if (loading && !session) {
    return (
      <section className="rounded-2xl border border-border bg-white px-6 py-10 text-sm text-muted shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:px-8">
        Loading your profile…
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="My Profile"
        description="Update your personal details and signature used for approvals, invoices, and workspace activity."
      />
      <SettingsPanelBody>
        <NoteBanner>
          {canEditName
            ? "Email is managed by your organisation admin. Contact support if you need to change the login email on this account."
            : "Your name and email are managed by your organisation admin. Contact your company administrator if you need them updated."}
        </NoteBanner>

        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy text-lg font-bold text-white">
              {form.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- external Cloudinary URL
                <img
                  src={form.avatarUrl}
                  alt="Profile picture"
                  className="h-full w-full object-cover"
                />
              ) : (
                `${form.firstName.charAt(0)}${form.lastName.charAt(0)}`.toUpperCase() ||
                "U"
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-navy">Profile picture</p>
              <p className="mt-0.5 text-xs text-muted">
                PNG, JPEG, or WebP up to 2MB. Shown in Messages and workspace
                activity.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer rounded-xl border border-border bg-white px-3.5 py-2 text-xs font-semibold text-navy hover:bg-surface">
              {avatarUploading
                ? "Uploading…"
                : form.avatarUrl
                  ? "Change photo"
                  : "Upload photo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={avatarUploading}
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  void onAvatarSelected(file);
                }}
              />
            </label>
            {form.avatarUrl ? (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, avatarUrl: "" }))}
                className="rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold text-muted hover:text-navy"
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <FieldInput
            id="profile-first-name"
            label="First name"
            required
            disabled={!canEditName}
            hint={
              canEditName ? undefined : "Managed by your organisation admin."
            }
            value={form.firstName}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, firstName: value }))
            }
          />
          <FieldInput
            id="profile-last-name"
            label="Last name"
            required
            disabled={!canEditName}
            hint={
              canEditName ? undefined : "Managed by your organisation admin."
            }
            value={form.lastName}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, lastName: value }))
            }
          />
          <FieldInput
            id="profile-email"
            label="Email"
            value={session?.user.email ?? ""}
            onChange={() => undefined}
            disabled
            hint="Login email cannot be changed here."
          />
          <FieldInput
            id="profile-phone"
            label="Phone"
            value={form.phone}
            onChange={(value) => setForm((prev) => ({ ...prev, phone: value }))}
            placeholder="+234…"
          />
          <FieldInput
            id="profile-job-title"
            label="Job title"
            value={form.jobTitle}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, jobTitle: value }))
            }
            placeholder="e.g. HR Manager"
          />
        </div>

        <div>
          <h3 className="text-sm font-semibold text-navy">Address</h3>
          <p className="mt-1 text-sm text-muted">
            Used on approvals and documents where your details appear.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <FieldInput
                id="profile-address-1"
                label="Address line 1"
                value={form.addressLine1}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, addressLine1: value }))
                }
              />
            </div>
            <div className="md:col-span-2">
              <FieldInput
                id="profile-address-2"
                label="Address line 2"
                value={form.addressLine2}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, addressLine2: value }))
                }
              />
            </div>
            <FieldSelect
              label="Country"
              value={form.country}
              onChange={(value) =>
                setForm((prev) => ({
                  ...prev,
                  country: value,
                  state: "",
                  city: "",
                }))
              }
              options={[...locationCountryOptions]}
            />
            {isNigeria ? (
              <FieldSelect
                label="State"
                value={form.state}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, state: value, city: "" }))
                }
                options={[...nigeriaStateOptions]}
              />
            ) : (
              <FieldInput
                id="profile-state"
                label="State / Region"
                value={form.state}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, state: value }))
                }
              />
            )}
            {isNigeria && cityOptions.length > 0 ? (
              <FieldSelect
                label="City"
                value={form.city}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, city: value }))
                }
                options={cityOptions}
              />
            ) : (
              <FieldInput
                id="profile-city"
                label="City"
                value={form.city}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, city: value }))
                }
              />
            )}
            <FieldInput
              id="profile-postal"
              label="Postal code"
              value={form.postalCode}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, postalCode: value }))
              }
            />
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-navy">Signature</h3>
          <p className="mt-1 text-sm text-muted">
            Upload a clear signature image for approval workflows and invoices.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-border bg-surface/50 px-4 py-4">
            <div className="flex h-16 w-40 items-center justify-center overflow-hidden rounded-lg border border-border bg-white">
              {form.signatureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.signatureUrl}
                  alt="Your signature"
                  className="max-h-full max-w-full object-contain p-2"
                />
              ) : (
                <span className="px-2 text-center text-xs text-muted">
                  No signature yet
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <label className="inline-flex cursor-pointer rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={signatureUploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    void onSignatureSelected(file);
                    event.target.value = "";
                  }}
                />
                {signatureUploading ? "Uploading…" : "Upload signature"}
              </label>
              {form.signatureUrl ? (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, signatureUrl: "" }))
                  }
                  className="ml-2 text-sm font-semibold text-danger hover:underline"
                >
                  Remove
                </button>
              ) : null}
              <p className="text-xs text-muted">PNG, JPEG, or WebP · max 2MB</p>
            </div>
          </div>
        </div>
      </SettingsPanelBody>
      <SettingsActions
        busy={saving}
        onSave={onSave}
        onCancel={() => setForm(saved)}
      />
    </section>
  );
}
