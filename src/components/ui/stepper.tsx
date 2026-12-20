"use client";

export type StepperStep = {
  id: string | number;
  title: string;
  description?: string;
  /** Logical step number passed to `onStepSelect`; defaults to position + 1. */
  number?: number;
};

type StepperProps = {
  steps: readonly StepperStep[];
  currentStep: number;
  onStepSelect?: (step: number) => void;
  label?: string;
};

export function Stepper({
  steps,
  currentStep,
  onStepSelect,
  label = "Progress",
}: StepperProps) {
  return (
    <nav aria-label={label}>
      <ol className="relative space-y-0">
        {steps.map((step, index) => {
          const stepNumber = step.number ?? index + 1;
          const active = currentStep === stepNumber;
          const completed = currentStep > stepNumber;
          const isLast = index === steps.length - 1;
          const content = (
            <>
              <span
                className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition ${
                  active || completed
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-white text-muted"
                }`}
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
              </span>
              <span className="min-w-0 flex-1 pt-0.5">
                <span
                  className={`block text-sm font-semibold ${
                    active || completed ? "text-navy" : "text-muted"
                  }`}
                >
                  {step.title}
                  {completed ? <span className="sr-only"> (completed)</span> : null}
                </span>
                {step.description ? (
                  <span className="mt-0.5 block text-xs text-muted">
                    {step.description}
                  </span>
                ) : null}
              </span>
            </>
          );

          return (
            <li key={step.id} className="relative pb-8 last:pb-0">
              {!isLast ? (
                <span
                  className={`absolute top-8 left-[15px] h-[calc(100%-16px)] w-px ${
                    completed ? "bg-primary" : "bg-border"
                  }`}
                  aria-hidden
                />
              ) : null}
              {onStepSelect ? (
                <button
                  type="button"
                  onClick={() => onStepSelect(stepNumber)}
                  aria-current={active ? "step" : undefined}
                  className="flex w-full gap-4 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {content}
                </button>
              ) : (
                <div
                  className="flex gap-4"
                  aria-current={active ? "step" : undefined}
                >
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
