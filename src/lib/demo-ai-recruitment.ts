export type MatchFit = "Strong" | "Review" | "Low";

export type AiRecruitmentTab = "shortlist" | "assistant" | "drafts";

export type AiMatch = {
  id: string;
  candidateName: string;
  initials: string;
  accent: string;
  vacancyTitle: string;
  clientCompany: string | null;
  stage: string;
  score: number;
  fit: MatchFit;
  reason: string;
  strengths: string[];
  gaps: string[];
  questions: string[];
};

export type AiDraftKind =
  | "Job description"
  | "Interview kit"
  | "Offer outline"
  | "Screening note";

export type AiDraftStatus = "Ready" | "Needs review";

export type AiDraft = {
  id: string;
  title: string;
  kind: AiDraftKind;
  vacancyTitle: string;
  updatedLabel: string;
  status: AiDraftStatus;
  body: string;
};

export type AssistantRole = "assistant" | "user";

export type AssistantMessage = {
  id: string;
  role: AssistantRole;
  text: string;
};

export const aiRecruitmentTabs: { id: AiRecruitmentTab; label: string }[] = [
  { id: "shortlist", label: "Shortlist" },
  { id: "assistant", label: "Assistant" },
  { id: "drafts", label: "Drafts" },
];

export const matchFitOptions: MatchFit[] = ["Strong", "Review", "Low"];

export const draftKindOptions: AiDraftKind[] = [
  "Job description",
  "Interview kit",
  "Offer outline",
  "Screening note",
];

export const assistantPrompts = [
  "Rank the strongest matches for this role",
  "Draft a job description from the vacancy",
  "Write five interview questions",
  "Summarise who still needs a decision",
] as const;

export const demoAiMatches: AiMatch[] = [
  {
    id: "m1",
    candidateName: "Ruth Etim",
    initials: "RE",
    accent: "#e11d48",
    vacancyTitle: "Customer Service Officer",
    clientCompany: "Summit Retail Group",
    stage: "Offer",
    score: 91,
    fit: "Strong",
    reason:
      "Retail floor experience, weekend cover, and a verbal offer already accepted.",
    strengths: [
      "Shop-floor service recovery",
      "Weekend availability confirmed",
      "Score above the Summit benchmark",
    ],
    gaps: ["Till reconciliation not yet observed on site"],
    questions: [
      "Walk through a refund you handled when the customer was already upset.",
      "Which weekend shifts can you cover through January?",
    ],
  },
  {
    id: "m2",
    candidateName: "Funke Adewale",
    initials: "FA",
    accent: "#08bb1e",
    vacancyTitle: "Customer Service Officer",
    clientCompany: "Summit Retail Group",
    stage: "Screening",
    score: 84,
    fit: "Strong",
    reason: "Shoprite retail background and confirmed weekend availability.",
    strengths: ["Retail tenure", "English fluency", "Job-board application is complete"],
    gaps: ["No Summit product knowledge yet"],
    questions: [
      "How do you recover a queue when two tills go down?",
      "Are you able to start before month end?",
    ],
  },
  {
    id: "m3",
    candidateName: "Tunde Lawal",
    initials: "TL",
    accent: "#051C3D",
    vacancyTitle: "Security Officer",
    clientCompany: "BrightPath Facilities",
    stage: "Screening",
    score: 83,
    fit: "Strong",
    reason: "Prior night-shift site work and a valid ID already on file.",
    strengths: ["Night-shift history", "Victoria Island commute is feasible"],
    gaps: ["Client induction not booked"],
    questions: [
      "Describe the last incident you logged at a gate.",
      "Can you cover both night and relief day shifts?",
    ],
  },
  {
    id: "m4",
    candidateName: "Maryam Sule",
    initials: "MS",
    accent: "#7c3aed",
    vacancyTitle: "Recruitment Specialist",
    clientCompany: null,
    stage: "Interview",
    score: 88,
    fit: "Strong",
    reason: "Internal hiring seat. Second interview with Ada is already on the calendar.",
    strengths: ["LinkedIn sourcing", "High screen score"],
    gaps: ["Offer band not confirmed against the draft salary"],
    questions: [
      "How would you fill twelve security seats before 20 December?",
      "Which sources worked best on your last volume hire?",
    ],
  },
  {
    id: "m5",
    candidateName: "Kemi Balogun",
    initials: "KB",
    accent: "#0A7C66",
    vacancyTitle: "Payroll Officer",
    clientCompany: null,
    stage: "Applied",
    score: 85,
    fit: "Strong",
    reason: "Accounting HND and Excel packs that match the internal payroll draft.",
    strengths: ["Payroll-adjacent experience", "NDPA awareness mentioned in notes"],
    gaps: ["Vacancy is still a draft, so scoring used the wizard summary only"],
    questions: [
      "Which payroll exceptions do you check before a lock?",
      "How do you handle a missing attendance day?",
    ],
  },
  {
    id: "m6",
    candidateName: "Hassan Bello",
    initials: "HB",
    accent: "#2857FF",
    vacancyTitle: "Security Officer",
    clientCompany: "BrightPath Facilities",
    stage: "Interview",
    score: 76,
    fit: "Review",
    reason: "Night-shift preference is a fit, but the client supervisor interview is still open.",
    strengths: ["Walk-in with ID", "Interview already booked"],
    gaps: ["Score sits under the strong-match line"],
    questions: ["Confirm night-shift for the full Victoria Island roster."],
  },
  {
    id: "m7",
    candidateName: "Blessing Udo",
    initials: "BU",
    accent: "#d4921a",
    vacancyTitle: "Cleaner",
    clientCompany: "BrightPath Facilities",
    stage: "Screening",
    score: 79,
    fit: "Review",
    reason: "Site cleaning experience, but the chemical-handling note is incomplete.",
    strengths: ["Day-shift preference matches the cleaner roster"],
    gaps: ["No COSHH-style induction recorded"],
    questions: ["Which cleaning chemicals have you been signed off to use?"],
  },
  {
    id: "m8",
    candidateName: "Peter Okon",
    initials: "PO",
    accent: "#2857FF",
    vacancyTitle: "Warehouse Associate",
    clientCompany: "Harbor Logistics Ltd",
    stage: "Offer",
    score: 73,
    fit: "Review",
    reason: "Offer is drafted. HSE booking is the only open item before start.",
    strengths: ["Referral with depot experience"],
    gaps: ["HSE slot not confirmed"],
    questions: ["Can you attend the Harbor HSE session this week?"],
  },
  {
    id: "m9",
    candidateName: "Ikechukwu Obi",
    initials: "IO",
    accent: "#0A7C66",
    vacancyTitle: "Warehouse Associate",
    clientCompany: "Harbor Logistics Ltd",
    stage: "Screening",
    score: 64,
    fit: "Review",
    reason: "Supervisor asked for a trial shift. Score is below the offer line.",
    strengths: ["Referral", "Willing to trial"],
    gaps: ["No completed trial yet"],
    questions: ["Which morning can you attend the Apapa trial shift?"],
  },
  {
    id: "m10",
    candidateName: "Chidi Nnamdi",
    initials: "CN",
    accent: "#d4921a",
    vacancyTitle: "Cleaner",
    clientCompany: "BrightPath Facilities",
    stage: "Applied",
    score: 48,
    fit: "Low",
    reason: "WhatsApp application only. Phone screen has not happened, so the match is thin.",
    strengths: ["Applied quickly after the blast"],
    gaps: ["No availability", "No prior site named"],
    questions: ["Complete a five-minute phone screen before scoring again."],
  },
  {
    id: "m11",
    candidateName: "Seyi Ajayi",
    initials: "SA",
    accent: "#1f9e8f",
    vacancyTitle: "Security Officer",
    clientCompany: "BrightPath Facilities",
    stage: "Rejected",
    score: 41,
    fit: "Low",
    reason: "Cannot cover night shift, which this BrightPath roster requires.",
    strengths: ["Walk-in ID was valid"],
    gaps: ["Availability fails the vacancy rule"],
    questions: ["Do not re-open unless a day-only seat is added."],
  },
  {
    id: "m12",
    candidateName: "Amaka Nwosu",
    initials: "AN",
    accent: "#DB2777",
    vacancyTitle: "Receptionist",
    clientCompany: "Summit Retail Group",
    stage: "Hired",
    score: 90,
    fit: "Strong",
    reason: "Already started. Kept here as the benchmark profile for the next receptionist seat.",
    strengths: ["Agency hire", "Fire marshal training complete"],
    gaps: ["Seat is filled"],
    questions: ["Use this profile when the next Summit front-desk seat opens."],
  },
];

export const demoAiDrafts: AiDraft[] = [
  {
    id: "d1",
    title: "Security Officer — refreshed description",
    kind: "Job description",
    vacancyTitle: "Security Officer",
    updatedLabel: "13 Dec 2026",
    status: "Ready",
    body: "Night and day officers for BrightPath Victoria Island. Valid ID, prior site experience, and night-shift availability. Client induction follows the offer. Salary band ₦95,000 – ₦110,000 per month.",
  },
  {
    id: "d2",
    title: "Summit CSO interview kit",
    kind: "Interview kit",
    vacancyTitle: "Customer Service Officer",
    updatedLabel: "13 Dec 2026",
    status: "Ready",
    body: "1. Recover a queue when two tills fail.\n2. Handle a refund the customer disputes.\n3. Confirm weekend cover through January.\n4. Explain a time you followed a till procedure you disagreed with.\n5. Start date before month end.",
  },
  {
    id: "d3",
    title: "Harbor warehouse offer outline",
    kind: "Offer outline",
    vacancyTitle: "Warehouse Associate",
    updatedLabel: "11 Dec 2026",
    status: "Needs review",
    body: "Offer for Peter Okon, contingent on the Harbor HSE session. Start after the booking is confirmed. Keep the referral source on the employee record.",
  },
  {
    id: "d4",
    title: "Chidi Nnamdi screening note",
    kind: "Screening note",
    vacancyTitle: "Cleaner",
    updatedLabel: "13 Dec 2026",
    status: "Needs review",
    body: "WhatsApp blast application. No phone screen yet. Do not advance until availability and a prior site are captured.",
  },
];

export const openingAssistantMessage: AssistantMessage = {
  id: "a0",
  role: "assistant",
  text: "I can rank people already in your pipelines, draft a job description, or prepare interview questions. Pick a role, then ask. This preview uses the sample shortlist until the assistant is connected.",
};

export function assistantReply(prompt: string, focus: string) {
  const q = prompt.toLowerCase();
  const pool =
    focus === "all"
      ? demoAiMatches
      : demoAiMatches.filter((row) => row.vacancyTitle === focus);
  const strong = pool.filter((row) => row.fit === "Strong" && row.stage !== "Hired");
  const review = pool.filter((row) => row.fit === "Review");
  const roleLabel = focus === "all" ? "open roles" : focus;

  if (q.includes("interview")) {
    const kit = pool[0]?.questions.join("\n") ?? "Confirm availability, site experience, and start date.";
    return {
      text: `Interview kit for ${roleLabel}:\n${kit}`,
      draft: {
        title: `${roleLabel} interview kit`,
        kind: "Interview kit" as const,
        vacancyTitle: focus === "all" ? "All roles" : focus,
        updatedLabel: "Just now",
        status: "Ready" as const,
        body: kit,
      },
    };
  }

  if (q.includes("job description") || q.includes("draft")) {
    const body = `Role: ${roleLabel}. Outsourced or internal seat as posted. Highlight shift pattern, site, and the must-have checks already used in screening. Keep salary language aligned with the vacancy band.`;
    return {
      text: body,
      draft: {
        title: `${roleLabel} — job description`,
        kind: "Job description" as const,
        vacancyTitle: focus === "all" ? "All roles" : focus,
        updatedLabel: "Just now",
        status: "Needs review" as const,
        body,
      },
    };
  }

  if (q.includes("decision") || q.includes("summar")) {
    const names = review.map((row) => row.candidateName).slice(0, 4);
    return {
      text: `${review.length} people on ${roleLabel} still need a decision${
        names.length ? `: ${names.join(", ")}.` : "."
      } Strong matches not yet hired: ${strong.length}.`,
    };
  }

  const top = (strong.length ? strong : pool).slice(0, 3);
  const lines = top.map(
    (row) => `${row.candidateName} (${row.score}) — ${row.reason}`,
  );
  return {
    text: top.length
      ? `Top matches for ${roleLabel}:\n${lines.join("\n")}`
      : `No scored people for ${roleLabel} yet. Add candidates on the vacancy, then run scoring again.`,
  };
}
