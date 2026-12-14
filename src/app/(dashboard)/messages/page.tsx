import { Suspense } from "react";
import { MessagesPage } from "@/components/communication/messages-page";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <MessagesPage />
    </Suspense>
  );
}
