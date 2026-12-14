"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
} from "@/components/clients/form-fields";
import {
  getEmployeeOnboarding,
  submitEmployeeOnboarding,
  type EmployeeOnboardingSession,
} from "@/lib/api";
import { uploadOnboardingFile } from "@/lib/onboarding-upload";
import { DOCUMENT_TYPE_OPTIONS } from "@/lib/add-employee-options";
import { locationCountryOptions } from "@/lib/add-location-options";
import { toast } from "@/lib/toast";

type DocRow = {
  id: string;
  type: string;
  name: string;
  fileKey?: string;
  mimeType?: string;
  fileSize?: number;
};

const STEPS = [
  "Personal Information",
  "Contact Information",
  "Emergency Contact",
  "Identification & Documents",
  "Bank & Payment Information",
  "Review & Submit",
] as const;

function parseBank(notes: string | null | undefined) {
  if (!notes) return { bankName: "", accountName: "", accountNumber: "" };
  try {
    const data = JSON.parse(notes) as Record<string, string>;
    return {
      bankName: data.bankName ?? "",
      accountName: data.accountName ?? "",
      accountNumber: data.accountNumber ?? "",
    };
  } catch {
    return { bankName: "", accountName: "", accountNumber: "" };
  }
}

export function EmployeeOnboardingPortal() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<EmployeeOnboardingSession | null>(null);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState("Prefer not to say");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [maritalStatus, setMaritalStatus] = useState("—");
  const [nationality, setNationality] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [alternativePhone, setAlternativePhone] = useState("");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("Nigeria");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");

  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactRelationship, setEmergencyContactRelationship] =
    useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [emergencyContactAltPhone, setEmergencyContactAltPhone] = useState("");
  const [emergencyContactAddress, setEmergencyContactAddress] = useState("");

  const [documents, setDocuments] = useState<DocRow[]>([]);
  const [newDocType, setNewDocType] = useState<string>(DOCUMENT_TYPE_OPTIONS[0]);
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getEmployeeOnboarding(token);
        if (cancelled) return;
        setSession(data);
        const emp = data.employee;
        setFirstName(emp.firstName ?? "");
        setMiddleName(emp.middleName ?? "");
        setLastName(emp.lastName ?? "");
        setGender(
          emp.gender === "male"
            ? "Male"
            : emp.gender === "female"
              ? "Female"
              : emp.gender === "other"
                ? "Other"
                : "Prefer not to say",
        );
        setDateOfBirth(emp.dateOfBirth?.slice(0, 10) ?? "");
        setMaritalStatus(
          emp.maritalStatus
            ? emp.maritalStatus.charAt(0).toUpperCase() +
                emp.maritalStatus.slice(1)
            : "—",
        );
        setNationality(emp.nationality ?? "");
        setPhotoUrl(emp.photoUrl ?? "");
        setEmail(emp.email ?? "");
        setPhone(emp.phone ?? "");
        setAlternativePhone(emp.alternativePhone ?? "");
        setAddress(emp.address ?? "");
        setCountry(emp.country ?? "Nigeria");
        setState(emp.state ?? "");
        setCity(emp.city ?? "");
        setEmergencyContactName(emp.emergencyContactName ?? "");
        setEmergencyContactRelationship(emp.emergencyContactRelationship ?? "");
        setEmergencyContactPhone(emp.emergencyContactPhone ?? "");
        setEmergencyContactAltPhone(emp.emergencyContactAltPhone ?? "");
        setEmergencyContactAddress(emp.emergencyContactAddress ?? "");
        const bank = parseBank(emp.compensationNotes);
        setBankName(bank.bankName);
        setAccountName(bank.accountName);
        setAccountNumber(bank.accountNumber);
        setDocuments(
          data.documents.map((doc) => ({
            id: doc.id,
            type: doc.type,
            name: doc.name,
            fileKey: doc.fileKey ?? undefined,
          })),
        );
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load form.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const genderApi = useMemo(() => {
    if (gender === "Male") return "male";
    if (gender === "Female") return "female";
    if (gender === "Other") return "other";
    return "prefer_not_to_say";
  }, [gender]);

  async function onSubmit() {
    if (!firstName.trim() || !lastName.trim()) {
      toast.error("Missing name", "Enter your first and last name.");
      setStep(0);
      return;
    }
    setSubmitting(true);
    try {
      const marital =
        maritalStatus === "—"
          ? undefined
          : (maritalStatus.toLowerCase() as
              | "single"
              | "married"
              | "divorced"
              | "widowed"
              | "other");
      await submitEmployeeOnboarding(token, {
        firstName: firstName.trim(),
        middleName: middleName.trim() || undefined,
        lastName: lastName.trim(),
        gender: genderApi,
        dateOfBirth: dateOfBirth || undefined,
        maritalStatus: marital,
        nationality: nationality.trim() || undefined,
        photoUrl: photoUrl || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        alternativePhone: alternativePhone.trim() || undefined,
        address: address.trim() || undefined,
        country: country.trim() || undefined,
        state: state.trim() || undefined,
        city: city.trim() || undefined,
        emergencyContactName: emergencyContactName.trim() || undefined,
        emergencyContactRelationship:
          emergencyContactRelationship.trim() || undefined,
        emergencyContactPhone: emergencyContactPhone.trim() || undefined,
        emergencyContactAltPhone: emergencyContactAltPhone.trim() || undefined,
        emergencyContactAddress: emergencyContactAddress.trim() || undefined,
        compensationNotes: JSON.stringify({
          bankName: bankName.trim() || undefined,
          accountName: accountName.trim() || undefined,
          accountNumber: accountNumber.trim() || undefined,
          paymentMethod: "Bank Transfer",
        }),
        documents: documents
          .filter((doc) => doc.fileKey)
          .map((doc) => ({
            type: doc.type,
            name: doc.name || doc.type,
            fileKey: doc.fileKey,
            mimeType: doc.mimeType,
            fileSize: doc.fileSize,
          })),
      });
      setDone(true);
    } catch (err) {
      toast.error(
        "Submit failed",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Shell>
        <p className="text-sm text-muted">Loading your onboarding form…</p>
      </Shell>
    );
  }

  if (error) {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold text-navy">Link unavailable</h1>
        <p className="mt-2 text-sm text-muted">{error}</p>
      </Shell>
    );
  }

  if (done) {
    return (
      <Shell>
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          Pending HR Review
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-navy">
          Your Information Has Been Submitted
        </h1>
        <p className="mt-3 text-sm text-muted">
          Your information has been successfully submitted and is awaiting
          review by the HR team. You will be notified if additional information
          or corrections are required.
        </p>
      </Shell>
    );
  }

  if (!session) return null;

  return (
    <Shell>
      <p className="text-xs font-semibold tracking-wide text-primary uppercase">
        {session.companyName}
      </p>
      <h1 className="mt-2 text-2xl font-semibold text-navy">
        Complete Your Employee Profile
      </h1>
      <p className="mt-2 text-sm text-muted">
        Welcome to {session.companyName}. Please provide the information below
        to complete your onboarding. Your information will be reviewed by the
        company&apos;s HR team.
      </p>

      {session.correctionNotes ? (
        <div className="mt-4 rounded-xl border border-[#ffd7a8] bg-[#fff4e5] px-4 py-3 text-sm text-navy">
          <p className="font-semibold">HR requested corrections</p>
          <p className="mt-1 text-muted">{session.correctionNotes}</p>
        </div>
      ) : null}

      <ol className="mt-6 flex flex-wrap gap-2">
        {STEPS.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => setStep(index)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                step === index
                  ? "bg-primary text-white"
                  : "bg-surface text-muted"
              }`}
            >
              {index + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-6 space-y-4">
        {step === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldInput id="fn" label="First Name" required value={firstName} onChange={setFirstName} />
            <FieldInput id="mn" label="Middle Name" value={middleName} onChange={setMiddleName} />
            <FieldInput id="ln" label="Last Name" required value={lastName} onChange={setLastName} />
            <FieldSelect label="Gender" value={gender} onChange={setGender} options={["Prefer not to say", "Male", "Female", "Other"]} />
            <FieldInput id="dob" label="Date of Birth" type="date" value={dateOfBirth} onChange={setDateOfBirth} />
            <FieldSelect label="Marital Status" value={maritalStatus} onChange={setMaritalStatus} options={["—", "Single", "Married", "Divorced", "Widowed", "Other"]} />
            <FieldInput id="nat" label="Nationality" value={nationality} onChange={setNationality} />
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-sm font-semibold text-navy">Profile photo</p>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  void uploadOnboardingFile(token, file, "image")
                    .then((uploaded) => {
                      setPhotoUrl(uploaded.url);
                      toast.success("Photo uploaded", "Profile photo saved.");
                    })
                    .catch((err) =>
                      toast.error(
                        "Upload failed",
                        err instanceof Error ? err.message : "Try again.",
                      ),
                    );
                }}
              />
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt="" className="mt-3 h-16 w-16 rounded-xl object-cover" />
              ) : null}
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldInput id="email" label="Email" type="email" value={email} onChange={setEmail} />
            <FieldInput id="phone" label="Phone" value={phone} onChange={setPhone} />
            <FieldInput id="alt" label="Alternative Phone" value={alternativePhone} onChange={setAlternativePhone} />
            <FieldSelect
              label="Country"
              value={country}
              onChange={setCountry}
              options={locationCountryOptions}
              searchPlaceholder="Search countries…"
            />
            <FieldInput id="state" label="State" value={state} onChange={setState} />
            <FieldInput id="city" label="City" value={city} onChange={setCity} />
            <div className="sm:col-span-2">
              <FieldTextarea id="address" label="Residential Address" value={address} onChange={setAddress} />
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldInput id="ecn" label="Contact Full Name" value={emergencyContactName} onChange={setEmergencyContactName} />
            <FieldInput id="ecr" label="Relationship" value={emergencyContactRelationship} onChange={setEmergencyContactRelationship} />
            <FieldInput id="ecp" label="Phone Number" value={emergencyContactPhone} onChange={setEmergencyContactPhone} />
            <FieldInput id="eca" label="Alternative Phone" value={emergencyContactAltPhone} onChange={setEmergencyContactAltPhone} />
            <div className="sm:col-span-2">
              <FieldTextarea id="ecaddr" label="Residential Address" value={emergencyContactAddress} onChange={setEmergencyContactAddress} />
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            {documents.map((doc) => (
              <div key={doc.id} className="rounded-xl border border-border p-4">
                <p className="text-sm font-semibold text-navy">{doc.type}</p>
                <p className="text-xs text-muted">{doc.name || "Pending upload"}</p>
                {doc.fileKey ? (
                  <p className="mt-1 text-xs text-primary">Uploaded</p>
                ) : null}
              </div>
            ))}
            <div className="rounded-xl border border-dashed border-border p-4">
              <FieldSelect
                label="Document type"
                value={newDocType}
                onChange={setNewDocType}
                options={DOCUMENT_TYPE_OPTIONS}
              />
              <input
                type="file"
                className="mt-3 block w-full text-sm"
                accept="image/*,.pdf,.doc,.docx"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  void uploadOnboardingFile(token, file, "document")
                    .then((uploaded) => {
                      setDocuments((prev) => [
                        ...prev,
                        {
                          id: `new-${Date.now()}`,
                          type: newDocType,
                          name: file.name,
                          fileKey: uploaded.url,
                          mimeType: file.type,
                          fileSize: uploaded.bytes,
                        },
                      ]);
                      toast.success("Document uploaded", file.name);
                    })
                    .catch((err) =>
                      toast.error(
                        "Upload failed",
                        err instanceof Error ? err.message : "Try again.",
                      ),
                    );
                }}
              />
              <p className="mt-2 text-xs text-muted">
                Upload ID, certificates, or other supporting documents.
              </p>
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldInput id="bank" label="Bank Name" value={bankName} onChange={setBankName} />
            <FieldInput id="accName" label="Account Name" value={accountName} onChange={setAccountName} />
            <FieldInput id="accNo" label="Account Number" value={accountNumber} onChange={setAccountNumber} />
          </div>
        ) : null}

        {step === 5 ? (
          <div className="space-y-3 text-sm text-navy">
            <p>
              <span className="font-semibold">Name:</span>{" "}
              {[firstName, middleName, lastName].filter(Boolean).join(" ")}
            </p>
            <p>
              <span className="font-semibold">Email:</span> {email || "—"}
            </p>
            <p>
              <span className="font-semibold">Phone:</span> {phone || "—"}
            </p>
            <p>
              <span className="font-semibold">Documents:</span>{" "}
              {documents.filter((d) => d.fileKey).length}
            </p>
            <p className="text-muted">
              By submitting, you confirm the information is accurate for HR
              review.
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-8 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <button
          type="button"
          disabled={step === 0 || submitting}
          onClick={() => setStep((value) => Math.max(0, value - 1))}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
        >
          Back
        </button>
        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((value) => Math.min(STEPS.length - 1, value + 1))}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Continue
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={() => void onSubmit()}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {submitting ? "Submitting…" : "Submit for HR review"}
          </button>
        )}
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-[linear-gradient(180deg,#f7faf8_0%,#ffffff_40%)] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-2xl rounded-2xl border border-border bg-white p-6 shadow-[0_16px_40px_rgba(5,28,61,0.06)] sm:p-8">
        {children}
      </div>
    </main>
  );
}
