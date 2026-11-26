import { VaultProvider } from "@/lib/vault/VaultProvider";
import { VaultGate } from "@/lib/vault/VaultGate";
import { PanicGuard } from "@/lib/vault/PanicGuard";

export default function PrivateLayout({ children }: LayoutProps<"/">) {
  return (
    <VaultProvider>
      <PanicGuard />
      <VaultGate>{children}</VaultGate>
    </VaultProvider>
  );
}
