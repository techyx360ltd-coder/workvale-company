import type { PasswordPolicy } from "@/lib/api";

export function passwordPolicyChecks(password: string, policy: PasswordPolicy) {
  const checks = [
    {
      label: `At least ${policy.minLength} characters`,
      met: password.length >= policy.minLength,
    },
  ];
  if (policy.requireNumber) {
    checks.push({ label: "A number", met: /\d/.test(password) });
  }
  if (policy.requireSymbol) {
    checks.push({ label: "A symbol", met: /[^A-Za-z0-9]/.test(password) });
  }
  if (policy.requireMixedCase) {
    checks.push({
      label: "Upper and lower case letters",
      met: /[a-z]/.test(password) && /[A-Z]/.test(password),
    });
  }
  return checks;
}

export function meetsPasswordPolicy(password: string, policy: PasswordPolicy | null) {
  return !policy || passwordPolicyChecks(password, policy).every((check) => check.met);
}

/** Live checklist of the company's password rules. */
export function PasswordPolicyChecklist({
  password,
  policy,
}: {
  password: string;
  policy: PasswordPolicy | null;
}) {
  if (!policy) {
    return <p className="mt-3 text-sm text-slate">Use 8 to 72 characters.</p>;
  }
  return (
    <ul className="mt-3 space-y-1 text-sm" aria-label="Password requirements">
      {passwordPolicyChecks(password, policy).map((check) => (
        <li
          key={check.label}
          className={check.met ? "text-primary" : "text-slate"}
        >
          <span aria-hidden className="mr-1.5 inline-block w-3">
            {check.met ? "✓" : "•"}
          </span>
          {check.label}
          <span className="sr-only">{check.met ? " (met)" : " (not met)"}</span>
        </li>
      ))}
    </ul>
  );
}
