"use client";

import { Suspense } from "react";
import { CareersApplyPage } from "@/components/careers/careers-apply-page";

export default function CareersApplyRoute() {
  return (
    <Suspense fallback={null}>
      <CareersApplyPage />
    </Suspense>
  );
}
