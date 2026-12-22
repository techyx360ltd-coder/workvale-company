"use client";

import { Suspense } from "react";
import { CareersCompanyPage } from "@/components/careers/careers-company-page";

export default function CareersCompanyRoute() {
  return (
    <Suspense fallback={null}>
      <CareersCompanyPage />
    </Suspense>
  );
}
