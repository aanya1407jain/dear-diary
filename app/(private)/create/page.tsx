import { Suspense } from "react";
import { CreateWizard } from "@/components/create/CreateWizard";

export const metadata = { title: "Make your diary" };

export default function Page() {
  return (
    <Suspense>
      <CreateWizard />
    </Suspense>
  );
}
