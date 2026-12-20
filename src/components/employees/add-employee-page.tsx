"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Dispatch,
  SetStateAction,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  FieldInput,
  FieldSelect,
  FieldTextarea,
  SectionIntro,
} from "@/components/clients/form-fields";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { useDashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/dashboard/topbar";
import { Stepper } from "@/components/ui/stepper";
import { ImportEmployeesModal } from "@/components/employees/import-employees-modal";
import { organisationLabel } from "@/lib/company-session";
import {
  addEmployeeSteps,
  DOCUMENT_TYPE_OPTIONS,
  initialAddEmployeeForm,
  type AddEmployeeFormState,
  type AddEmployeePath,
  type PendingDocument,
} from "@/lib/add-employee-options";
import { buildCreateEmployeePayload } from "@/lib/add-employee-map";
import {
  addEmployeeDocument,
  createEmployee,
  listClientContacts,
  listClientContracts,
  listClients,
  listDepartments,
  listLocations,
  sendEmployeeOnboardingInvite,
  type ApiClientContact,
  type ApiContract,
  type ApiDepartment,
  type ApiLocation,
} from "@/lib/api";
import { uploadToCloudinary } from "@/lib/cloudinary-upload";
import {
  citiesForNigeriaState,
  locationCountryOptions,
  nigeriaStateOptions,
} from "@/lib/add-location-options";
import { toast } from "@/lib/toast";

type NamedOption = { id: string; name: string };

function updateField<K extends keyof AddEmployeeFormState>(
  setForm: Dispatch<SetStateAction<AddEmployeeFormState>>,
  key: K,
  value: AddEmployeeFormState[K],
) {
  setForm((prev) => ({ ...prev, [key]: value }));
}

function namesOf(rows: NamedOption[]) {
  return rows.map((row) => row.name);
}

function idForName(rows: NamedOption[], name: string) {
  return rows.find((row) => row.name === name)?.id ?? "";
}

type SuccessState = {
  id: string;
  name: string;
  employeeNumber: string;
  deploymentCreated: boolean;
  documentCount: number;
  portalAccessEnabled: boolean;
  mode: "draft" | "complete" | "invite";
};

export function AddEmployeePage() {
  const router = useRouter();
  const { openSidebar } = useDashboardShell();
  const [path, setPath] = useState<AddEmployeePath>("choice");
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<AddEmployeeFormState>(initialAddEmployeeForm);
  const [documents, setDocuments] = useState<PendingDocument[]>([]);
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [success, setSuccess] = useState<SuccessState | null>(null);

  const [clients, setClients] = useState<NamedOption[]>([]);
  const [departments, setDepartments] = useState<ApiDepartment[]>([]);
  const [locations, setLocations] = useState<ApiLocation[]>([]);
  const [contacts, setContacts] = useState<ApiClientContact[]>([]);
  const [contracts, setContracts] = useState<ApiContract[]>([]);

  const isOutsourced = form.category === "Outsourced";
  const visibleSteps = useMemo(
    () =>
      isOutsourced
        ? [1, 2, 3, 4, 5, 6, 7, 8]
        : [1, 2, 3, 5, 6, 7, 8],
    [isOutsourced],
  );
  const stepperSteps = useMemo(
    () =>
      addEmployeeSteps
        .map((item, index) => ({ ...item, number: index + 1 }))
        .filter((item) => visibleSteps.includes(item.number)),
    [visibleSteps],
  );

  const cityOptions =
    form.country === "Nigeria" ? citiesForNigeriaState(form.state) : [];

  const clientDepartments = useMemo(
    () =>
      departments
        .filter((row) => !row.clientId || row.clientId === form.clientId)
        .map((row) => ({ id: row.id, name: row.name })),
    [departments, form.clientId],
  );
  const clientLocations = useMemo(
    () =>
      locations
        .filter((row) => !row.clientId || row.clientId === form.clientId)
        .map((row) => ({
          id: row.id,
          name: row.name,
        })),
    [locations, form.clientId],
  );
  const contactOptions = useMemo(
    () =>
      contacts.map((row) => ({
        id: row.id,
        name: `${row.firstName} ${row.lastName}`.trim(),
      })),
    [contacts],
  );
  const contractOptions = useMemo(
    () => contracts.map((row) => ({ id: row.id, name: row.title })),
    [contracts],
  );
  const orgDepartments = useMemo(
    () => departments.map((row) => ({ id: row.id, name: row.name })),
    [departments],
  );
  const orgLocations = useMemo(
    () => locations.map((row) => ({ id: row.id, name: row.name })),
    [locations],
  );

  useEffect(() => {
    let cancelled = false;
    async function loadBase() {
      try {
        const [clientRows, deptRows, locationRows] = await Promise.all([
          listClients("active"),
          listDepartments(),
          listLocations(),
        ]);
        if (cancelled) return;
        setClients(
          clientRows
            .map((row) => ({ id: row.id, name: row.name }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
        setDepartments(deptRows);
        setLocations(locationRows);
      } catch {
        /* toast on submit if lists empty */
      }
    }
    void loadBase();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!form.clientId) {
      setContacts([]);
      setContracts([]);
      return;
    }
    let cancelled = false;
    async function loadClientExtras() {
      try {
        const [contactRows, contractRows, deptRows, locationRows] =
          await Promise.all([
            listClientContacts(form.clientId),
            listClientContracts(form.clientId),
            listDepartments(form.clientId),
            listLocations(form.clientId),
          ]);
        if (cancelled) return;
        setContacts(contactRows);
        setContracts(contractRows);
        setDepartments((prev) => {
          const map = new Map(prev.map((row) => [row.id, row]));
          for (const row of deptRows) map.set(row.id, row);
          return Array.from(map.values());
        });
        setLocations((prev) => {
          const map = new Map(prev.map((row) => [row.id, row]));
          for (const row of locationRows) map.set(row.id, row);
          return Array.from(map.values());
        });
      } catch {
        /* optional extras */
      }
    }
    void loadClientExtras();
    return () => {
      cancelled = true;
    };
  }, [form.clientId]);

  function resetAll() {
    setForm(initialAddEmployeeForm);
    setDocuments([]);
    setStep(1);
    setSuccess(null);
    setPath("choice");
  }

  function validateStep(current: number): string | null {
    if (current === 1) {
      if (!form.category) return "Select an employee type.";
      if (!form.employmentArrangement) return "Select an employment arrangement.";
    }
    if (current === 2) {
      if (!form.firstName.trim() || !form.lastName.trim()) {
        return "Enter first and last name.";
      }
      if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        return "Enter a valid personal email address.";
      }
    }
    if (current === 4 && isOutsourced) {
      if (!form.clientId) return "Select a client company for this deployment.";
    }
    if (current === 8) {
      if (!form.firstName.trim() || !form.lastName.trim()) {
        return "Personal name is required before saving.";
      }
      if (isOutsourced && !form.clientId) {
        return "Outsourced employees need a client assignment.";
      }
    }
    return null;
  }

  function goNext() {
    const error = validateStep(step);
    if (error) {
      toast.error("Complete this step", error);
      return;
    }
    const idx = visibleSteps.indexOf(step);
    const next = visibleSteps[idx + 1];
    if (next) setStep(next);
  }

  function goBack() {
    const idx = visibleSteps.indexOf(step);
    const prev = visibleSteps[idx - 1];
    if (prev) setStep(prev);
  }

  function selectStep(next: number) {
    if (!visibleSteps.includes(next)) return;
    if (next <= step) {
      setStep(next);
      return;
    }
    for (const candidate of visibleSteps) {
      if (candidate >= next) break;
      const error = validateStep(candidate);
      if (error) {
        toast.error("Complete earlier steps", error);
        setStep(candidate);
        return;
      }
    }
    setStep(next);
  }

  async function uploadPendingDocuments(employeeId: string) {
    let count = 0;
    for (const doc of documents) {
      let fileKey = doc.uploadedUrl;
      let mimeType = doc.mimeType;
      let fileSize = doc.fileSize;
      if (doc.file && !fileKey) {
        const uploaded = await uploadToCloudinary(doc.file, "document");
        fileKey = uploaded.url;
        mimeType = doc.file.type;
        fileSize = uploaded.bytes;
      }
      if (!fileKey) continue;
      await addEmployeeDocument(employeeId, {
        type: doc.type,
        name: doc.name,
        fileKey,
        mimeType,
        fileSize,
      });
      count += 1;
    }
    return count;
  }

  async function submit(mode: "draft" | "complete" | "invite") {
    if (mode === "complete") {
      const error = validateStep(8) || validateStep(2);
      if (error) {
        toast.error("Cannot add employee", error);
        return;
      }
    }
    if (mode === "invite") {
      if (!form.firstName.trim() || !form.lastName.trim()) {
        toast.error("Missing name", "Enter first and last name.");
        return;
      }
      if (!form.email.trim()) {
        toast.error("Email required", "Invitations need an email address.");
        return;
      }
    }
    if (mode === "draft" && !form.firstName.trim()) {
      toast.error("Missing name", "Enter at least a first name to save a draft.");
      return;
    }

    setSaving(true);
    try {
      const payload = buildCreateEmployeePayload(
        {
          ...form,
          lastName: form.lastName.trim() || form.firstName.trim(),
        },
        mode,
      );
      const created = await createEmployee(payload);
      const documentCount = await uploadPendingDocuments(created.id);
      const fullName = `${created.firstName} ${created.lastName}`.trim();

      if (
        mode === "invite" ||
        (mode === "complete" && form.portalAccessEnabled)
      ) {
        try {
          const invite = await sendEmployeeOnboardingInvite(created.id);
          toast.success(
            invite.emailSent ? "Onboarding invite sent" : "Onboarding link ready",
            invite.emailSent
              ? `Invitation emailed to ${form.email.trim()}.`
              : `Link created (email logged in API console): ${invite.inviteUrl}`,
          );
        } catch (inviteError) {
          toast.error(
            "Invite not sent",
            inviteError instanceof Error
              ? inviteError.message
              : "Employee was created; resend the invite from the employees list.",
          );
        }
      }

      setSuccess({
        id: created.id,
        name: fullName,
        employeeNumber: created.employeeNumber,
        deploymentCreated: Boolean(created.deploymentCreated),
        documentCount,
        portalAccessEnabled: form.portalAccessEnabled || mode === "invite",
        mode,
      });
      setPath("success");
      toast.success(
        mode === "draft"
          ? "Draft saved"
          : mode === "invite"
            ? "Employee pending onboarding"
            : "Employee added",
        `${fullName} · ${created.employeeNumber}`,
      );
    } catch (error) {
      toast.error(
        "Unable to save employee",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function onPhotoSelected(file: File | undefined) {
    if (!file) return;
    try {
      const uploaded = await uploadToCloudinary(file, "image");
      setForm((prev) => ({
        ...prev,
        photoUrl: uploaded.url,
        photoName: file.name,
      }));
      toast.success("Photo uploaded", "Profile photograph ready.");
    } catch (error) {
      toast.error(
        "Photo upload failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  function addDocumentRow() {
    setDocuments((prev) => [
      ...prev,
      {
        id: `doc-${Date.now()}-${prev.length}`,
        type: DOCUMENT_TYPE_OPTIONS[0],
        name: "",
      },
    ]);
  }

  return (
    <>
      <Topbar
        breadcrumb="Business Management / Employees / Add"
        onOpenSidebar={openSidebar}
      />
      <div className="space-y-6 px-6 pt-8 pb-8 lg:px-8">
        {path !== "success" ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-3xl">
              <h1 className="font-sans text-2xl font-semibold tracking-normal text-navy sm:text-[1.75rem]">
                Add New Employee
              </h1>
              <p className="mt-1.5 text-sm text-muted sm:text-base">
                Add an employee to your workforce by completing their personal
                information, employment details and onboarding requirements. You
                can also assign them to a client company where applicable.
              </p>
            </div>
            {path === "manual" ? (
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void submit("draft")}
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                >
                  Save as Draft
                </button>
                <Link
                  href="/employees"
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
                >
                  Cancel
                </Link>
              </div>
            ) : null}
          </div>
        ) : null}

        {path === "choice" ? (
          <ChoiceScreen
            onManual={() => {
              setPath("manual");
              setStep(1);
            }}
            onInvite={() => setPath("invite")}
            onBulkImport={() => setImportOpen(true)}
          />
        ) : null}

        {path === "invite" ? (
          <InviteStub
            form={form}
            setForm={setForm}
            clients={clients}
            saving={saving}
            onBack={() => setPath("choice")}
            onSubmit={() => void submit("invite")}
          />
        ) : null}

        {path === "manual" ? (
          <div className="grid gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="h-fit rounded-2xl border border-border bg-white p-5 shadow-[0_8px_24px_rgba(5,28,61,0.04)] xl:sticky xl:top-24">
              <Stepper
                steps={stepperSteps}
                currentStep={step}
                onStepSelect={selectStep}
              />
            </aside>

            <div className="space-y-6">
              <div className="rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-8">
                {step === 1 ? (
                  <ClassificationStep form={form} setForm={setForm} />
                ) : null}
                {step === 2 ? (
                  <PersonalStep
                    form={form}
                    setForm={setForm}
                    cityOptions={cityOptions}
                    onPhotoSelected={onPhotoSelected}
                  />
                ) : null}
                {step === 3 ? (
                  <EmploymentStep
                    form={form}
                    setForm={setForm}
                    departments={orgDepartments}
                    locations={orgLocations}
                  />
                ) : null}
                {step === 4 && isOutsourced ? (
                  <ClientStep
                    form={form}
                    setForm={setForm}
                    clients={clients}
                    departments={clientDepartments}
                    locations={clientLocations}
                    contacts={contactOptions}
                    contracts={contractOptions}
                  />
                ) : null}
                {step === 5 ? (
                  <CompensationStep form={form} setForm={setForm} />
                ) : null}
                {step === 6 ? (
                  <DocumentsStep
                    documents={documents}
                    setDocuments={setDocuments}
                    onAdd={addDocumentRow}
                  />
                ) : null}
                {step === 7 ? (
                  <EmergencyStep form={form} setForm={setForm} />
                ) : null}
                {step === 8 ? (
                  <ReviewStep form={form} setForm={setForm} isOutsourced={isOutsourced} />
                ) : null}
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <button
                  type="button"
                  disabled={saving || visibleSteps.indexOf(step) === 0}
                  onClick={goBack}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface disabled:opacity-60"
                >
                  Back
                </button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  {step === visibleSteps[visibleSteps.length - 1] ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void submit("complete")}
                      className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                    >
                      {saving ? "Saving…" : "Add Employee"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={goNext}
                      className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                    >
                      Continue
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {path === "success" && success ? (
          <SuccessScreen
            success={success}
            onAddAnother={resetAll}
            onViewProfile={() => router.push("/employees")}
          />
        ) : null}
      </div>

      <ImportEmployeesModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={async () => {
          setImportOpen(false);
          router.push("/employees");
        }}
      />
    </>
  );
}

function ChoiceScreen({
  onManual,
  onInvite,
  onBulkImport,
}: {
  onManual: () => void;
  onInvite: () => void;
  onBulkImport: () => void;
}) {
  const { session } = useCompanySession();
  const companyName = organisationLabel(session?.organisation ?? null);

  return (
    <section className="w-full rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-8">
      <h2 className="text-xl font-semibold text-navy">Add Employee</h2>
      <p className="mt-2 text-sm text-muted">
        Add an employee to your workforce. Choose how you would like to get
        started.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <article className="flex h-full flex-col rounded-2xl border border-border p-5">
          <div className="flex flex-1 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                <path
                  d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-7 8a7 7 0 0 1 14 0M17 8h4M19 6v4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-navy">Add Employee Manually</h3>
              <p className="mt-1 text-sm text-muted">
                Enter the employee&apos;s information directly into {companyName}.
                You can complete their profile and employment details yourself.
              </p>
              <span className="mt-3 inline-flex rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
                Best for existing employees
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onManual}
            className="mt-5 w-full rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Continue
          </button>
        </article>

        <article className="flex h-full flex-col rounded-2xl border border-border p-5">
          <div className="flex flex-1 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f1ff] text-[#2f6fed]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                <path
                  d="M4 6h16v12H4V6Zm0 0 8 7 8-7M17 3h4v4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-navy">
                Invite Employee to Onboard
              </h3>
              <p className="mt-1 text-sm text-muted">
                Send an onboarding invitation so the employee can provide their
                personal information and upload required documents.
              </p>
              <span className="mt-3 inline-flex rounded-full bg-[#e8f1ff] px-2.5 py-1 text-xs font-semibold text-[#2f6fed]">
                Recommended for new hires
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onInvite}
            className="mt-5 w-full rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
          >
            Continue
          </button>
        </article>
      </div>
      <p className="mt-5 text-sm text-muted">
        Prefer a spreadsheet?{" "}
        <button
          type="button"
          onClick={onBulkImport}
          className="font-semibold text-primary hover:underline"
        >
          Bulk import employee
        </button>
      </p>
    </section>
  );
}

function InviteStub({
  form,
  setForm,
  clients,
  saving,
  onBack,
  onSubmit,
}: {
  form: AddEmployeeFormState;
  setForm: Dispatch<SetStateAction<AddEmployeeFormState>>;
  clients: NamedOption[];
  saving: boolean;
  onBack: () => void;
  onSubmit: () => void;
}) {
  return (
    <section className="w-full space-y-6 rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-8">
      <SectionIntro
        eyebrow="Invite to onboard"
        title="Create a pending employee record"
        description="We'll create the directory record now and send a secure onboarding link to the employee portal."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          id="inviteFirst"
          label="First name"
          required
          value={form.firstName}
          onChange={(v) => updateField(setForm, "firstName", v)}
        />
        <FieldInput
          id="inviteLast"
          label="Last name"
          required
          value={form.lastName}
          onChange={(v) => updateField(setForm, "lastName", v)}
        />
        <FieldInput
          id="inviteEmail"
          label="Email"
          required
          type="email"
          value={form.email}
          onChange={(v) => updateField(setForm, "email", v)}
        />
        <FieldSelect
          label="Employee type"
          value={form.category}
          onChange={(v) =>
            updateField(
              setForm,
              "category",
              v as AddEmployeeFormState["category"],
            )
          }
          options={["Internal", "Outsourced", "Candidate"]}
        />
        {form.category === "Outsourced" ? (
          <FieldSelect
            label="Client company"
            value={form.clientName}
            onChange={(name) => {
              setForm((prev) => ({
                ...prev,
                clientName: name,
                clientId: idForName(clients, name),
              }));
            }}
            options={
              clients.length ? namesOf(clients) : ["No active clients yet"]
            }
            disabled={!clients.length}
          />
        ) : null}
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Back
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onSubmit}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {saving ? "Creating…" : "Create pending employee"}
        </button>
      </div>
    </section>
  );
}

function SuccessScreen({
  success,
  onAddAnother,
  onViewProfile,
}: {
  success: SuccessState;
  onAddAnother: () => void;
  onViewProfile: () => void;
}) {
  const items = [
    {
      title: "Employee Profile Created",
      detail: "The employee is added to the company directory.",
      done: true,
    },
    {
      title: "Deployment Created",
      detail: "Client assignment is linked to their employee record.",
      done: success.deploymentCreated,
    },
    {
      title: "Payroll Profile Prepared",
      detail: "Compensation details are available to authorised payroll staff.",
      done: true,
    },
    {
      title: "Documents Stored",
      detail:
        success.documentCount > 0
          ? `${success.documentCount} document(s) attached.`
          : "No documents uploaded in this session.",
      done: success.documentCount > 0,
    },
            {
              title: "Account Invitation",
              detail: success.portalAccessEnabled
                ? "Onboarding invite created for the employee portal."
                : "Portal access was not enabled.",
              done: success.portalAccessEnabled,
            },
  ];

  return (
    <section className="w-full space-y-6 rounded-2xl border border-border bg-white p-6 shadow-[0_8px_24px_rgba(5,28,61,0.04)] sm:p-8">
      <div>
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          {success.mode === "draft"
            ? "Draft saved"
            : success.mode === "invite"
              ? "Pending onboarding"
              : "Employee added successfully"}
        </p>
        <h2 className="mt-2 text-2xl font-semibold text-navy">{success.name}</h2>
        <p className="mt-1 text-sm text-muted">{success.employeeNumber}</p>
        <p className="mt-3 text-sm text-muted">
          The employee record has been created. You can continue with onboarding
          activities from their profile.
        </p>
      </div>
      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.title}
            className="flex gap-3 rounded-xl border border-border bg-surface/40 px-4 py-3"
          >
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${
                item.done ? "bg-primary" : "bg-muted"
              }`}
            >
              {item.done ? "✓" : "–"}
            </span>
            <div>
              <p className="text-sm font-semibold text-navy">{item.title}</p>
              <p className="text-xs text-muted">{item.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onViewProfile}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          View Employee Profile
        </button>
        <button
          type="button"
          onClick={onAddAnother}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
        >
          Add Another Employee
        </button>
        <Link
          href="/employees"
          className="rounded-xl border border-border px-4 py-2.5 text-center text-sm font-semibold text-navy hover:bg-surface"
        >
          Return to Employees
        </Link>
      </div>
    </section>
  );
}

function ClassificationStep({
  form,
  setForm,
}: {
  form: AddEmployeeFormState;
  setForm: Dispatch<SetStateAction<AddEmployeeFormState>>;
}) {
  return (
    <section>
      <SectionIntro
        eyebrow="Step 1"
        title="Employee Classification"
        description="Select the type of employee you are adding and define their employment arrangement."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldSelect
          label="Employee Type"
          required
          value={form.category}
          onChange={(v) =>
            updateField(setForm, "category", v as AddEmployeeFormState["category"])
          }
          options={["Internal", "Outsourced", "Candidate"]}
        />
        <FieldSelect
          label="Employment Arrangement"
          required
          value={form.employmentArrangement}
          onChange={(v) =>
            updateField(
              setForm,
              "employmentArrangement",
              v as AddEmployeeFormState["employmentArrangement"],
            )
          }
          options={[
            "Employed by Our Company",
            "Employed by Client Company",
            "Contractual Engagement",
            "Other",
          ]}
        />
        <FieldSelect
          label="Employee Status"
          required
          value={form.status}
          onChange={(v) =>
            updateField(setForm, "status", v as AddEmployeeFormState["status"])
          }
          options={["Active", "Pending Onboarding", "Inactive"]}
        />
        <FieldSelect
          label="Employee ID"
          value={form.employeeIdMode}
          onChange={(v) =>
            updateField(
              setForm,
              "employeeIdMode",
              v as AddEmployeeFormState["employeeIdMode"],
            )
          }
          options={["Automatically Generate", "Manually Enter"]}
        />
        {form.employeeIdMode === "Manually Enter" ? (
          <FieldInput
            id="manualEmployeeNumber"
            label="Employee number"
            value={form.employeeNumber}
            onChange={(v) => updateField(setForm, "employeeNumber", v)}
            placeholder="EMP-10021"
          />
        ) : null}
      </div>
      <p className="mt-4 text-xs text-muted">
        Employee classification determines which employment, deployment and
        management information is required during onboarding. Employment
        arrangement is configurable because an outsourcing company may not be
        the direct employer in every client contract.
      </p>
    </section>
  );
}

function PersonalStep({
  form,
  setForm,
  cityOptions,
  onPhotoSelected,
}: {
  form: AddEmployeeFormState;
  setForm: Dispatch<SetStateAction<AddEmployeeFormState>>;
  cityOptions: readonly string[];
  onPhotoSelected: (file: File | undefined) => void;
}) {
  return (
    <section>
      <SectionIntro
        eyebrow="Step 2"
        title="Personal Information"
        description="Enter the employee's basic personal details and contact information."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          id="firstName"
          label="First Name"
          required
          value={form.firstName}
          onChange={(v) => updateField(setForm, "firstName", v)}
        />
        <FieldInput
          id="middleName"
          label="Middle Name"
          value={form.middleName}
          onChange={(v) => updateField(setForm, "middleName", v)}
        />
        <FieldInput
          id="lastName"
          label="Last Name"
          required
          value={form.lastName}
          onChange={(v) => updateField(setForm, "lastName", v)}
        />
        <FieldSelect
          label="Gender"
          value={form.gender}
          onChange={(v) => updateField(setForm, "gender", v)}
          options={["Prefer not to say", "Male", "Female", "Other"]}
        />
        <FieldInput
          id="dob"
          label="Date of Birth"
          type="date"
          value={form.dateOfBirth}
          onChange={(v) => updateField(setForm, "dateOfBirth", v)}
        />
        <FieldSelect
          label="Marital Status"
          value={form.maritalStatus || "—"}
          onChange={(v) =>
            updateField(setForm, "maritalStatus", v === "—" ? "" : v)
          }
          options={["—", "Single", "Married", "Divorced", "Widowed", "Other"]}
        />
        <FieldInput
          id="email"
          label="Personal Email Address"
          type="email"
          value={form.email}
          onChange={(v) => updateField(setForm, "email", v)}
        />
        <FieldInput
          id="phone"
          label="Phone Number"
          value={form.phone}
          onChange={(v) => updateField(setForm, "phone", v)}
        />
        <FieldInput
          id="altPhone"
          label="Alternative Phone Number"
          value={form.alternativePhone}
          onChange={(v) => updateField(setForm, "alternativePhone", v)}
        />
        <FieldInput
          id="nationality"
          label="Nationality"
          value={form.nationality}
          onChange={(v) => updateField(setForm, "nationality", v)}
        />
        <FieldSelect
          label="Country"
          value={form.country}
          onChange={(v) => {
            setForm((prev) => ({
              ...prev,
              country: v,
              state: v === "Nigeria" ? prev.state : "",
              city: "",
            }));
          }}
          options={locationCountryOptions}
        />
        {form.country === "Nigeria" ? (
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
            label="State / Region"
            value={form.state}
            onChange={(v) => updateField(setForm, "state", v)}
          />
        )}
        {form.country === "Nigeria" && cityOptions.length > 0 ? (
          <FieldSelect
            label="City"
            value={form.city}
            onChange={(v) => updateField(setForm, "city", v)}
            options={cityOptions}
          />
        ) : (
          <FieldInput
            id="city"
            label="City"
            value={form.city}
            onChange={(v) => updateField(setForm, "city", v)}
          />
        )}
        <div className="sm:col-span-2">
          <FieldTextarea
            id="address"
            label="Residential Address"
            value={form.address}
            onChange={(v) => updateField(setForm, "address", v)}
          />
        </div>
      </div>
      <div className="mt-5 rounded-xl border border-dashed border-border bg-surface/50 px-4 py-4">
        <p className="text-sm font-semibold text-navy">Profile Photo</p>
        <p className="mt-1 text-xs text-muted">
          Upload a clear photograph to help identify the employee across your
          workforce records.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {form.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={form.photoUrl}
              alt=""
              className="h-14 w-14 rounded-xl object-cover"
            />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-navy text-xs font-bold text-white">
              Photo
            </span>
          )}
          <label className="cursor-pointer rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface">
            Upload Photo
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                void onPhotoSelected(file);
              }}
            />
          </label>
          {form.photoName ? (
            <span className="text-xs text-muted">{form.photoName}</span>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function EmploymentStep({
  form,
  setForm,
  departments,
  locations,
}: {
  form: AddEmployeeFormState;
  setForm: Dispatch<SetStateAction<AddEmployeeFormState>>;
  departments: NamedOption[];
  locations: NamedOption[];
}) {
  return (
    <section>
      <SectionIntro
        eyebrow="Step 3"
        title="Employment Details"
        description="Record the employee's official employment information, position and reporting structure."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          id="jobTitle"
          label="Job Title"
          value={form.jobTitle}
          onChange={(v) => updateField(setForm, "jobTitle", v)}
        />
        <FieldSelect
          label="Department"
          value={form.departmentName || "—"}
          onChange={(name) => {
            const clean = name === "—" ? "" : name;
            setForm((prev) => ({
              ...prev,
              departmentName: clean,
              departmentId: clean ? idForName(departments, clean) : "",
            }));
          }}
          options={["—", ...namesOf(departments)]}
        />
        <FieldSelect
          label="Employment Type"
          value={form.employmentType}
          onChange={(v) => updateField(setForm, "employmentType", v)}
          options={["Full-time", "Part-time", "Contract", "Temporary"]}
        />
        <FieldInput
          id="hireDate"
          label="Employment Start Date"
          type="date"
          value={form.hireDate}
          onChange={(v) => updateField(setForm, "hireDate", v)}
        />
        <FieldInput
          id="probation"
          label="Probation End Date"
          type="date"
          value={form.probationEndDate}
          onChange={(v) => updateField(setForm, "probationEndDate", v)}
        />
        <FieldInput
          id="confirmation"
          label="Confirmation Date"
          type="date"
          value={form.confirmationDate}
          onChange={(v) => updateField(setForm, "confirmationDate", v)}
        />
        <FieldInput
          id="endDate"
          label="Employment End Date"
          type="date"
          value={form.employmentEndDate}
          onChange={(v) => updateField(setForm, "employmentEndDate", v)}
        />
        <FieldSelect
          label="Work Location"
          value={form.workLocationName || "—"}
          onChange={(name) => {
            const clean = name === "—" ? "" : name;
            setForm((prev) => ({
              ...prev,
              workLocationName: clean,
              workLocationId: clean ? idForName(locations, clean) : "",
            }));
          }}
          options={["—", ...namesOf(locations)]}
        />
        <FieldInput
          id="qualification"
          label="Highest Qualification"
          value={form.qualification}
          onChange={(v) => updateField(setForm, "qualification", v)}
        />
        <FieldInput
          id="grade"
          label="Employee Grade / Level"
          value={form.grade}
          onChange={(v) => updateField(setForm, "grade", v)}
        />
        <FieldInput
          id="costCentre"
          label="Cost Centre"
          value={form.costCentre}
          onChange={(v) => updateField(setForm, "costCentre", v)}
        />
        <div className="sm:col-span-2">
          <FieldTextarea
            id="jobDescription"
            label="Job Description"
            value={form.jobDescription}
            onChange={(v) => updateField(setForm, "jobDescription", v)}
          />
        </div>
        <div className="sm:col-span-2">
          <FieldTextarea
            id="internalNotes"
            label="Internal Notes"
            value={form.internalNotes}
            onChange={(v) => updateField(setForm, "internalNotes", v)}
          />
        </div>
      </div>
    </section>
  );
}

function ClientStep({
  form,
  setForm,
  clients,
  departments,
  locations,
  contacts,
  contracts,
}: {
  form: AddEmployeeFormState;
  setForm: Dispatch<SetStateAction<AddEmployeeFormState>>;
  clients: NamedOption[];
  departments: NamedOption[];
  locations: NamedOption[];
  contacts: NamedOption[];
  contracts: NamedOption[];
}) {
  return (
    <section>
      <SectionIntro
        eyebrow="Step 4"
        title="Client Assignment"
        description="Assign the employee to the client company where they will provide services and record their deployment details."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldSelect
          label="Client Company"
          required
          value={form.clientName}
          onChange={(name) => {
            setForm((prev) => ({
              ...prev,
              clientName: name,
              clientId: idForName(clients, name),
              clientDepartmentId: "",
              clientDepartmentName: "",
              clientLocationId: "",
              clientLocationName: "",
              supervisorContactId: "",
              supervisorContactName: "",
              contractId: "",
              contractName: "",
            }));
          }}
          options={
            clients.length ? namesOf(clients) : ["No active clients — add one first"]
          }
          disabled={!clients.length}
        />
        <FieldInput
          id="assignedPosition"
          label="Assigned Position"
          value={form.deploymentJobTitle}
          onChange={(v) => updateField(setForm, "deploymentJobTitle", v)}
          placeholder={form.jobTitle || "Role at client site"}
        />
        <FieldSelect
          label="Client Department"
          value={form.clientDepartmentName || "—"}
          onChange={(name) => {
            const clean = name === "—" ? "" : name;
            setForm((prev) => ({
              ...prev,
              clientDepartmentName: clean,
              clientDepartmentId: clean ? idForName(departments, clean) : "",
            }));
          }}
          options={["—", ...namesOf(departments)]}
        />
        <FieldSelect
          label="Client Location / Branch"
          value={form.clientLocationName || "—"}
          onChange={(name) => {
            const clean = name === "—" ? "" : name;
            setForm((prev) => ({
              ...prev,
              clientLocationName: clean,
              clientLocationId: clean ? idForName(locations, clean) : "",
            }));
          }}
          options={["—", ...namesOf(locations)]}
        />
        <FieldInput
          id="deployStart"
          label="Deployment Start Date"
          type="date"
          value={form.deploymentStartDate}
          onChange={(v) => updateField(setForm, "deploymentStartDate", v)}
        />
        <FieldInput
          id="deployEnd"
          label="Expected End Date"
          type="date"
          value={form.deploymentExpectedEndDate}
          onChange={(v) => updateField(setForm, "deploymentExpectedEndDate", v)}
        />
        <FieldSelect
          label="Client Supervisor"
          value={form.supervisorContactName || "—"}
          onChange={(name) => {
            const clean = name === "—" ? "" : name;
            setForm((prev) => ({
              ...prev,
              supervisorContactName: clean,
              supervisorContactId: clean ? idForName(contacts, clean) : "",
            }));
          }}
          options={["—", ...namesOf(contacts)]}
        />
        <FieldSelect
          label="Applicable Contract"
          value={form.contractName || "—"}
          onChange={(name) => {
            const clean = name === "—" ? "" : name;
            setForm((prev) => ({
              ...prev,
              contractName: clean,
              contractId: clean ? idForName(contracts, clean) : "",
            }));
          }}
          options={["—", ...namesOf(contracts)]}
        />
        <div className="sm:col-span-2">
          <FieldTextarea
            id="deployNotes"
            label="Deployment Notes"
            value={form.deploymentNotes}
            onChange={(v) => updateField(setForm, "deploymentNotes", v)}
          />
        </div>
      </div>
      <p className="mt-4 text-xs text-muted">
        An employee can have multiple deployment records over time. Previous
        assignments are retained as employment history rather than overwritten.
      </p>
    </section>
  );
}

function CompensationStep({
  form,
  setForm,
}: {
  form: AddEmployeeFormState;
  setForm: Dispatch<SetStateAction<AddEmployeeFormState>>;
}) {
  return (
    <section>
      <SectionIntro
        eyebrow="Step 5"
        title="Compensation & Payroll"
        description="Configure the employee's compensation structure and payroll information."
      />
      <h4 className="mb-3 text-sm font-semibold text-navy">Salary Information</h4>
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldSelect
          label="Salary Frequency"
          value={form.salaryFrequency}
          onChange={(v) => updateField(setForm, "salaryFrequency", v)}
          options={["Monthly", "Weekly", "Biweekly"]}
        />
        <FieldSelect
          label="Overtime Eligibility"
          value={form.overtimeEligible}
          onChange={(v) => updateField(setForm, "overtimeEligible", v)}
          options={["Yes", "No"]}
        />
        <FieldInput
          id="basicSalary"
          label="Basic Salary"
          value={form.basicSalary}
          onChange={(v) => updateField(setForm, "basicSalary", v)}
          placeholder="0.00"
        />
        <FieldInput
          id="housing"
          label="Housing Allowance"
          value={form.housingAllowance}
          onChange={(v) => updateField(setForm, "housingAllowance", v)}
        />
        <FieldInput
          id="transport"
          label="Transport Allowance"
          value={form.transportAllowance}
          onChange={(v) => updateField(setForm, "transportAllowance", v)}
        />
        <FieldInput
          id="otherAllow"
          label="Other Allowances"
          value={form.otherAllowances}
          onChange={(v) => updateField(setForm, "otherAllowances", v)}
        />
        <FieldSelect
          label="Payment Method"
          value={form.paymentMethod}
          onChange={(v) => updateField(setForm, "paymentMethod", v)}
          options={["Bank Transfer", "Other"]}
        />
      </div>
      <h4 className="mt-6 mb-3 text-sm font-semibold text-navy">Bank Information</h4>
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          id="bankName"
          label="Bank Name"
          value={form.bankName}
          onChange={(v) => updateField(setForm, "bankName", v)}
        />
        <FieldInput
          id="accountName"
          label="Account Name"
          value={form.accountName}
          onChange={(v) => updateField(setForm, "accountName", v)}
        />
        <FieldInput
          id="accountNumber"
          label="Account Number"
          value={form.accountNumber}
          onChange={(v) => updateField(setForm, "accountNumber", v)}
        />
        <FieldSelect
          label="Pension Applicability"
          value={form.pensionApplicable}
          onChange={(v) => updateField(setForm, "pensionApplicable", v)}
          options={["Yes", "No"]}
        />
        <div className="sm:col-span-2">
          <FieldTextarea
            id="taxNotes"
            label="Tax / Statutory Notes"
            value={form.taxNotes}
            onChange={(v) => updateField(setForm, "taxNotes", v)}
          />
        </div>
      </div>
      <p className="mt-4 text-xs text-muted">
        Compensation details are confidential and should only be accessible to
        authorised payroll and finance personnel.
      </p>
    </section>
  );
}

function DocumentsStep({
  documents,
  setDocuments,
  onAdd,
}: {
  documents: PendingDocument[];
  setDocuments: Dispatch<SetStateAction<PendingDocument[]>>;
  onAdd: () => void;
}) {
  return (
    <section>
      <SectionIntro
        eyebrow="Step 6"
        title="Employee Documents"
        description="Upload and manage documents required for employee onboarding, verification and employment records."
      />
      <div className="space-y-4">
        {documents.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-surface/40 px-4 py-8 text-center text-sm text-muted">
            No documents added yet. You can continue and attach files later.
          </p>
        ) : (
          documents.map((doc) => (
            <div
              key={doc.id}
              className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-2"
            >
              <FieldSelect
                label="Document Type"
                value={doc.type}
                onChange={(type) =>
                  setDocuments((prev) =>
                    prev.map((row) =>
                      row.id === doc.id ? { ...row, type } : row,
                    ),
                  )
                }
                options={DOCUMENT_TYPE_OPTIONS}
              />
              <FieldInput
                id={`${doc.id}-name`}
                label="Document Name"
                value={doc.name}
                onChange={(name) =>
                  setDocuments((prev) =>
                    prev.map((row) =>
                      row.id === doc.id ? { ...row, name } : row,
                    ),
                  )
                }
                placeholder="e.g. National ID — front"
              />
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-semibold text-navy">
                  Upload File
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    setDocuments((prev) =>
                      prev.map((row) =>
                        row.id === doc.id
                          ? {
                              ...row,
                              file,
                              name: row.name || file.name,
                              mimeType: file.type,
                              fileSize: file.size,
                            }
                          : row,
                      ),
                    );
                  }}
                  className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
                />
                {doc.file ? (
                  <p className="mt-1 text-xs text-muted">{doc.file.name}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() =>
                  setDocuments((prev) => prev.filter((row) => row.id !== doc.id))
                }
                className="text-left text-sm font-semibold text-danger sm:col-span-2"
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="mt-4 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-navy hover:bg-surface"
      >
        + Add Another Document
      </button>
    </section>
  );
}

function EmergencyStep({
  form,
  setForm,
}: {
  form: AddEmployeeFormState;
  setForm: Dispatch<SetStateAction<AddEmployeeFormState>>;
}) {
  return (
    <section>
      <SectionIntro
        eyebrow="Step 7"
        title="Emergency Contact"
        description="Provide details of someone the company can contact in case of an emergency."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          id="ecName"
          label="Contact Full Name"
          value={form.emergencyContactName}
          onChange={(v) => updateField(setForm, "emergencyContactName", v)}
        />
        <FieldInput
          id="ecRel"
          label="Relationship"
          value={form.emergencyContactRelationship}
          onChange={(v) =>
            updateField(setForm, "emergencyContactRelationship", v)
          }
        />
        <FieldInput
          id="ecPhone"
          label="Phone Number"
          value={form.emergencyContactPhone}
          onChange={(v) => updateField(setForm, "emergencyContactPhone", v)}
        />
        <FieldInput
          id="ecAlt"
          label="Alternative Phone Number"
          value={form.emergencyContactAltPhone}
          onChange={(v) => updateField(setForm, "emergencyContactAltPhone", v)}
        />
        <div className="sm:col-span-2">
          <FieldTextarea
            id="ecAddress"
            label="Residential Address"
            value={form.emergencyContactAddress}
            onChange={(v) => updateField(setForm, "emergencyContactAddress", v)}
          />
        </div>
        <div className="sm:col-span-2">
          <FieldTextarea
            id="additionalNotes"
            label="Additional Notes"
            value={form.additionalNotes}
            onChange={(v) => updateField(setForm, "additionalNotes", v)}
            placeholder="Optional workplace or accessibility notes"
          />
        </div>
      </div>
    </section>
  );
}

function ReviewStep({
  form,
  setForm,
  isOutsourced,
}: {
  form: AddEmployeeFormState;
  setForm: Dispatch<SetStateAction<AddEmployeeFormState>>;
  isOutsourced: boolean;
}) {
  const { session } = useCompanySession();
  const companyName = organisationLabel(session?.organisation ?? null);

  return (
    <section>
      <SectionIntro
        eyebrow="Step 8"
        title="Employee Portal Access"
        description={`Configure whether the employee should have access to their personal ${companyName} portal.`}
      />
      <FieldSelect
        label="Enable Employee Portal Access"
        value={form.portalAccessEnabled ? "Yes, create an employee account." : "No, add employee record only."}
        onChange={(v) =>
          updateField(
            setForm,
            "portalAccessEnabled",
            v.startsWith("Yes"),
          )
        }
        options={[
          "No, add employee record only.",
          "Yes, create an employee account.",
        ]}
      />
      <p className="mt-2 text-xs text-muted">
        Creating an employee record does not automatically create a login
        account. Enable portal access or use Invite to send the onboarding link.
      </p>

      <h4 className="mt-8 text-sm font-semibold text-navy">Review & Confirmation</h4>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        <ReviewTile label="Name" value={`${form.firstName} ${form.middleName} ${form.lastName}`.replace(/\s+/g, " ").trim()} />
        <ReviewTile label="Type" value={form.category} />
        <ReviewTile label="Job title" value={form.jobTitle || "—"} />
        <ReviewTile label="Email" value={form.email || "—"} />
        {isOutsourced ? (
          <ReviewTile label="Client" value={form.clientName || "—"} />
        ) : null}
        <ReviewTile
          label="Portal access"
          value={form.portalAccessEnabled ? "Enabled" : "Record only"}
        />
      </dl>
    </section>
  );
}

function ReviewTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface/50 px-3 py-3">
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-navy">{value}</dd>
    </div>
  );
}
