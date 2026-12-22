"use client";

import { Suspense } from "react";
import { CareersVacancyPage } from "@/components/careers/careers-vacancy-page";

export default function CareersVacancyRoute() {
  return (
    <Suspense fallback={null}>
      <CareersVacancyPage />
    </Suspense>
  );
}
