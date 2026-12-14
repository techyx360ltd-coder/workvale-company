"use client";

import { Suspense } from "react";
import { EmployeeOnboardingPortal } from "@/components/employees/employee-onboarding-portal";

export default function EmployeeOnboardingRoute() {
  return (
    <Suspense fallback={null}>
      <EmployeeOnboardingPortal />
    </Suspense>
  );
}
