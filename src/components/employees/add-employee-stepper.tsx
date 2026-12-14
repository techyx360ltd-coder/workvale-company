"use client";

import { addEmployeeSteps } from "@/lib/add-employee-options";

type AddEmployeeStepperProps = {
  currentStep: number;
  visibleSteps: number[];
  onStepSelect?: (step: number) => void;
};

export function AddEmployeeStepper({
  currentStep,
  visibleSteps,
  onStepSelect,
}: AddEmployeeStepperProps) {
  const steps = addEmployeeSteps
    .map((step, index) => ({ ...step, number: index + 1 }))
    .filter((step) => visibleSteps.includes(step.number));

  return (
    <ol className="relative space-y-0">
      {steps.map((step, index) => {
        const active = currentStep === step.number;
        const completed = currentStep > step.number;
        const isLast = index === steps.length - 1;

        return (
          <li key={step.id} className="relative flex gap-4 pb-8 last:pb-0">
            {!isLast ? (
              <span
                className={`absolute top-8 left-[15px] h-[calc(100%-16px)] w-px ${
                  completed ? "bg-primary" : "bg-border"
                }`}
                aria-hidden
              />
            ) : null}

            <button
              type="button"
              onClick={() => onStepSelect?.(step.number)}
              className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition"
              style={{
                borderColor:
                  active || completed ? "var(--primary)" : "var(--border)",
                backgroundColor:
                  active || completed ? "var(--primary)" : "var(--white)",
                color: active || completed ? "#fff" : "var(--muted)",
              }}
              aria-current={active ? "step" : undefined}
            >
              {completed ? (
                <svg
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M3.5 8.5 6.5 11.5 12.5 4.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                index + 1
              )}
            </button>

            <button
              type="button"
              onClick={() => onStepSelect?.(step.number)}
              className="min-w-0 flex-1 pt-0.5 text-left"
            >
              <p
                className={`text-sm font-semibold ${
                  active ? "text-navy" : completed ? "text-navy" : "text-muted"
                }`}
              >
                {step.title}
              </p>
              <p className="mt-0.5 text-xs text-muted">{step.description}</p>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
