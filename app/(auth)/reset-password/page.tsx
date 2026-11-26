import { ResetPassword } from "@/components/auth/LinkLanding";

export const metadata = { title: "Reset password" };

export default async function Page({ searchParams }: PageProps<"/reset-password">) {
  const { code } = await searchParams;
  return <ResetPassword code={typeof code === "string" ? code : undefined} />;
}
