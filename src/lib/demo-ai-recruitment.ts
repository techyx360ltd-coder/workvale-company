/** Shared labels / prompts for the AI Recruitment Assistant UI. */

export type AiRecruitmentTab = "shortlist" | "assistant" | "drafts";

export const aiRecruitmentTabs: { id: AiRecruitmentTab; label: string }[] = [
  { id: "shortlist", label: "Shortlist" },
  { id: "assistant", label: "Assistant" },
  { id: "drafts", label: "Drafts" },
];

export const assistantPrompts = [
  "Rank the strongest matches for this role",
  "Draft a job description from the vacancy",
  "Write five interview questions",
  "Summarise who still needs a decision",
] as const;

export const openingAssistantMessage = {
  id: "a0",
  role: "assistant" as const,
  text: "I rank people already in your open vacancies, draft job text, and prepare interview questions. Pick a role, then ask — or run scoring to refresh the shortlist.",
};

export type AssistantMessage = {
  id: string;
  role: "assistant" | "user";
  text: string;
};
