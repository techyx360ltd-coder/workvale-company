"use client";

import { useParams } from "next/navigation";
import { ClientDetailPage } from "@/components/clients/client-detail-page";

export default function ViewClientCompanyPage() {
  const params = useParams<{ id: string }>();
  return <ClientDetailPage clientId={params.id} />;
}
