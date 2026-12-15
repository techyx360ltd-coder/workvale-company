"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
} from "@/components/clients/form-fields";
import {
  NoteBanner,
  SettingsActions,
  SettingsPanelBody,
  SettingsPanelHeader,
} from "@/components/settings/settings-ui";
import {
  businessTypeOptions,
  defaultCompanyBranding,
  defaultCompanyInformation,
  defaultRegionalPreferences,
  dateFormatOptions,
  settingsIndustryOptions,
  timeFormatOptions,
  timeZoneOptions,
  weekStartOptions,
  currencyOptions,
} from "@/lib/company-settings";
import {
  citiesForNigeriaState,
  locationCountryOptions,
  nigeriaStateOptions,
} from "@/lib/add-location-options";
import { toast } from "@/lib/toast";
import {
  applyBrandTheme,
  DEFAULT_PRIMARY,
  DEFAULT_SECONDARY,
} from "@/lib/brand-theme";
import { uploadCompanyLogo } from "@/lib/cloudinary-upload";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { useCompanySettings } from "@/components/settings/company-settings-context";
import { organisationLabel } from "@/lib/company-session";

const kycLockHint =
  "Locked after KYC approval. Contact Workvale support to request a change.";

export function CompanyInformationPanel() {
  const { settings, saveSection } = useCompanySettings();
  const [form, setForm] = useState(defaultCompanyInformation);
  const [saved, setSaved] = useState(defaultCompanyInformation);
  const kycApproved = settings?.kycApproved ?? false;
  const isNigeria = form.country === "Nigeria";
  const cityOptions = useMemo(
    () => (isNigeria ? citiesForNigeriaState(form.state) : []),
    [isNigeria, form.state],
  );

  useEffect(() => {
    if (!settings) return;
    setForm(settings.information);
    setSaved(settings.information);
  }, [settings]);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Company Information"
        description="Manage your registered business information and official company contact details."
      />
      <SettingsPanelBody>
        <NoteBanner>
          {kycApproved
            ? "Your company is KYC-approved. Registered company name, registration number, business type, industry, and official email cannot be edited. Contact Workvale support if these details need updating."
            : "After KYC approval, registered company name, registration number, business type, industry, and official email will be locked."}
        </NoteBanner>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldInput
            id="registeredName"
            label="Registered Company Name"
            value={form.registeredName}
            disabled={kycApproved}
            hint={kycApproved ? kycLockHint : undefined}
            onChange={(v) => setForm((prev) => ({ ...prev, registeredName: v }))}
          />
          <FieldInput
            id="tradingName"
            label="Trading Name"
            value={form.tradingName}
            onChange={(v) => setForm((prev) => ({ ...prev, tradingName: v }))}
          />
          <FieldInput
            id="registrationNumber"
            label="Company Registration Number"
            value={form.registrationNumber}
            disabled={kycApproved}
            hint={kycApproved ? kycLockHint : undefined}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, registrationNumber: v }))
            }
          />
          <FieldSelect
            label="Business Type"
            value={form.businessType}
            disabled={kycApproved}
            hint={kycApproved ? kycLockHint : undefined}
            onChange={(v) => setForm((prev) => ({ ...prev, businessType: v }))}
            options={businessTypeOptions}
          />
          <FieldSelect
            label="Industry"
            value={form.industry}
            disabled={kycApproved}
            hint={kycApproved ? kycLockHint : undefined}
            onChange={(v) => setForm((prev) => ({ ...prev, industry: v }))}
            options={settingsIndustryOptions}
          />
          <FieldInput
            id="email"
            label="Official Email Address"
            type="email"
            value={form.email}
            disabled={kycApproved}
            hint={kycApproved ? kycLockHint : undefined}
            onChange={(v) => setForm((prev) => ({ ...prev, email: v }))}
          />
          <FieldInput
            id="phone"
            label="Phone Number"
            value={form.phone}
            onChange={(v) => setForm((prev) => ({ ...prev, phone: v }))}
          />
          <FieldInput
            id="website"
            label="Website"
            value={form.website}
            onChange={(v) => setForm((prev) => ({ ...prev, website: v }))}
          />
          <FieldSelect
            label="Country"
            value={form.country}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, country: v, state: "", city: "" }))
            }
            options={locationCountryOptions}
          />
          {isNigeria ? (
            <FieldSelect
              label="State"
              value={form.state}
              onChange={(v) =>
                setForm((prev) => ({ ...prev, state: v, city: "" }))
              }
              options={nigeriaStateOptions}
            />
          ) : (
            <FieldInput
              id="state"
              label="State"
              value={form.state}
              onChange={(v) =>
                setForm((prev) => ({ ...prev, state: v, city: "" }))
              }
            />
          )}
          {isNigeria ? (
            <FieldSelect
              label="City"
              value={form.city}
              onChange={(v) => setForm((prev) => ({ ...prev, city: v }))}
              options={cityOptions}
              placeholder={form.state ? "Select city" : "Select a state first"}
            />
          ) : (
            <FieldInput
              id="city"
              label="City"
              value={form.city}
              onChange={(v) => setForm((prev) => ({ ...prev, city: v }))}
            />
          )}
          <div className="md:col-span-2">
            <FieldTextarea
              id="address"
              label="Business Address"
              value={form.address}
              onChange={(v) => setForm((prev) => ({ ...prev, address: v }))}
            />
          </div>
        </div>
      </SettingsPanelBody>
      <SettingsActions
        onSave={() => {
          void saveSection("information", form)
            .then(() => {
              setSaved(form);
              toast.success(
                "Company information saved",
                kycApproved
                  ? "Editable details were updated. KYC-locked fields were not changed."
                  : "Company profile updated.",
              );
            })
            .catch((error: unknown) => {
              toast.error(
                "Unable to save",
                error instanceof Error ? error.message : "Please try again.",
              );
            });
        }}
        onCancel={() => setForm(saved)}
      />
    </section>
  );
}

export function CompanyBrandingPanel() {
  const { settings, saveSection } = useCompanySettings();
  const { session, applyOrganisationBranding } = useCompanySession();
  const companyName = organisationLabel(session?.organisation ?? null);
  const [form, setForm] = useState(defaultCompanyBranding);
  const [saved, setSaved] = useState(defaultCompanyBranding);
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const savedRef = useRef(saved);
  savedRef.current = saved;

  async function onLogoSelected(file: File | undefined) {
    if (!file) return;
    setLogoUploading(true);
    try {
      const uploaded = await uploadCompanyLogo(file);
      setForm((prev) => ({
        ...prev,
        logoName: file.name,
        logoDataUrl: uploaded.url,
      }));
      toast.success(
        "Logo uploaded",
        "Save branding to apply this logo across the workspace.",
      );
    } catch (error: unknown) {
      toast.error(
        "Logo upload failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLogoUploading(false);
    }
  }

  useEffect(() => {
    if (!settings) return;
    setForm(settings.branding);
    setSaved(settings.branding);
    applyBrandTheme(
      settings.branding.primaryColour,
      settings.branding.secondaryColour,
    );
  }, [settings]);

  useEffect(() => {
    return () => {
      applyBrandTheme(
        savedRef.current.primaryColour,
        savedRef.current.secondaryColour,
      );
    };
  }, []);

  function updateColours(
    next: Partial<Pick<typeof form, "primaryColour" | "secondaryColour">>,
  ) {
    setForm((prev) => {
      const updated = { ...prev, ...next };
      applyBrandTheme(updated.primaryColour, updated.secondaryColour);
      return updated;
    });
  }

  function cancelChanges() {
    setForm(saved);
    applyBrandTheme(saved.primaryColour, saved.secondaryColour);
  }

  async function persistBranding(
    next: typeof form,
    successTitle: string,
    successDescription: string,
  ) {
    setSaving(true);
    applyBrandTheme(next.primaryColour, next.secondaryColour);
    setForm(next);
    try {
      await saveSection("branding", next);
      setSaved(next);
      applyOrganisationBranding(next.primaryColour, next.secondaryColour);
      toast.success(successTitle, successDescription);
    } catch (error: unknown) {
      applyBrandTheme(saved.primaryColour, saved.secondaryColour);
      setForm(saved);
      toast.error(
        "Unable to save",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  function restoreColourDefaults() {
    const next = {
      ...form,
      primaryColour: DEFAULT_PRIMARY,
      secondaryColour: DEFAULT_SECONDARY,
    };
    void persistBranding(
      next,
      "WorkVale defaults restored",
      "Primary and secondary colours are saved across the workspace.",
    );
  }

  function saveChanges() {
    void persistBranding(
      form,
      "Branding saved",
      "Workspace appearance updated.",
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Company Branding"
        description={`Customize how ${companyName} appears across its workspace. Brand colours apply to buttons, links, and accents — sidebar and page chrome stay WorkVale navy.`}
      />
      <SettingsPanelBody>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <p className="mb-1.5 text-sm font-semibold text-navy">Company Logo</p>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border bg-surface/50 px-4 py-4">
              <div
                className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl text-xs font-bold text-white"
                style={{ backgroundColor: form.primaryColour }}
              >
                {form.logoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.logoDataUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  "Logo"
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-navy">
                  {form.logoName || "No logo uploaded yet"}
                </p>
                <p className="text-xs text-muted">
                  PNG, JPEG, or WebP · square recommended · max 5MB
                </p>
              </div>
              <label
                className={`rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface ${
                  logoUploading || saving
                    ? "pointer-events-none opacity-60"
                    : "cursor-pointer"
                }`}
              >
                {logoUploading ? "Uploading…" : "Upload Logo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={logoUploading || saving}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    void onLogoSelected(file);
                  }}
                />
              </label>
            </div>
          </div>
          <BrandColourField
            id="primaryColour"
            label="Primary Brand Colour"
            value={form.primaryColour}
            onChange={(value) => updateColours({ primaryColour: value })}
          />
          <BrandColourField
            id="secondaryColour"
            label="Secondary Brand Colour"
            value={form.secondaryColour}
            onChange={(value) => updateColours({ secondaryColour: value })}
          />
          <FieldInput
            id="displayName"
            label="Workspace Display Name"
            value={form.displayName}
            onChange={(v) => setForm((prev) => ({ ...prev, displayName: v }))}
          />
          <FieldInput
            id="brandWebsite"
            label="Company Website"
            value={form.website}
            onChange={(v) => setForm((prev) => ({ ...prev, website: v }))}
          />
          <div className="md:col-span-2">
            <FieldTextarea
              id="welcomeMessage"
              label="Portal Welcome Message"
              value={form.welcomeMessage}
              onChange={(v) =>
                setForm((prev) => ({ ...prev, welcomeMessage: v }))
              }
            />
          </div>
        </div>
        <div
          className="rounded-2xl border border-border p-5"
          style={{
            background: `linear-gradient(135deg, ${form.primaryColour}22, ${form.secondaryColour}18)`,
          }}
        >
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">
            Branding preview
          </p>
          <p className="mt-2 text-xl font-semibold text-navy">
            {form.displayName || "Workspace name"}
          </p>
          <p className="mt-1 max-w-xl text-sm text-muted">
            {form.welcomeMessage}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              Soft highlight
            </span>
            <button
              type="button"
              className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white"
            >
              Primary button
            </button>
            <button
              type="button"
              className="rounded-xl bg-primary-hover px-3 py-1.5 text-xs font-semibold text-white"
            >
              Hover state
            </button>
          </div>
        </div>
      </SettingsPanelBody>
      <div className="flex flex-wrap gap-2 border-t border-border px-6 py-4 sm:px-8">
        <button
          type="button"
          onClick={saveChanges}
          disabled={saving}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={() => void restoreColourDefaults()}
          disabled={saving}
          className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
        >
          Restore to defaults
        </button>
        <button
          type="button"
          onClick={cancelChanges}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:text-navy"
        >
          Cancel
        </button>
      </div>
    </section>
  );
}

function BrandColourField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-navy">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onInput={(event) =>
            onChange((event.target as HTMLInputElement).value)
          }
          className="h-11 w-14 cursor-pointer rounded-xl border border-border bg-white p-1"
        />
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          className="h-11 min-w-0 flex-1 rounded-xl border border-border px-3 font-mono text-sm uppercase text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </div>
      <p className="mt-1.5 text-xs text-muted">
        Updates buttons, highlights, and navy text across the workspace as you
        drag.
      </p>
    </div>
  );
}

export function RegionalPreferencesPanel() {
  const { settings, saveSection } = useCompanySettings();
  const [form, setForm] = useState(defaultRegionalPreferences);
  const [saved, setSaved] = useState(defaultRegionalPreferences);

  useEffect(() => {
    if (!settings) return;
    setForm(settings.regional);
    setSaved(settings.regional);
  }, [settings]);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_8px_24px_rgba(5,28,61,0.04)]">
      <SettingsPanelHeader
        title="Regional Preferences"
        description="Configure the regional settings used for dates, time, currency and other workspace activities."
      />
      <SettingsPanelBody>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldSelect
            label="Country"
            value={form.country}
            onChange={(v) => setForm((prev) => ({ ...prev, country: v }))}
            options={locationCountryOptions}
          />
          <FieldSelect
            label="Time Zone"
            value={form.timeZone}
            onChange={(v) => setForm((prev) => ({ ...prev, timeZone: v }))}
            options={timeZoneOptions}
          />
          <FieldSelect
            label="Default Currency"
            value={form.currency}
            onChange={(v) => setForm((prev) => ({ ...prev, currency: v }))}
            options={currencyOptions}
          />
          <FieldSelect
            label="Date Format"
            value={form.dateFormat}
            onChange={(v) => setForm((prev) => ({ ...prev, dateFormat: v }))}
            options={dateFormatOptions}
          />
          <FieldSelect
            label="Time Format"
            value={form.timeFormat}
            onChange={(v) => setForm((prev) => ({ ...prev, timeFormat: v }))}
            options={timeFormatOptions}
          />
          <FieldSelect
            label="First Day of the Week"
            value={form.firstDayOfWeek}
            onChange={(v) =>
              setForm((prev) => ({ ...prev, firstDayOfWeek: v }))
            }
            options={weekStartOptions}
          />
        </div>
      </SettingsPanelBody>
      <SettingsActions
        onSave={() => {
          void saveSection("regional", form)
            .then(() => {
              setSaved(form);
              toast.success(
                "Regional preferences saved",
                "Dates, currency, and timezone now use these settings.",
              );
            })
            .catch((error: unknown) => {
              toast.error(
                "Unable to save",
                error instanceof Error ? error.message : "Please try again.",
              );
            });
        }}
        onCancel={() => setForm(saved)}
      />
    </section>
  );
}
