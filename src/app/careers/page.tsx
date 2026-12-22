"use client";

import { CareersMessage, CareersShell } from "@/components/careers/careers-shell";

export default function CareersIndexRoute() {
  return (
    <CareersShell>
      <CareersMessage
        title="Looking for a job?"
        body="Open the careers link shared by the company you want to work for to see their open roles and apply."
      />
    </CareersShell>
  );
}
