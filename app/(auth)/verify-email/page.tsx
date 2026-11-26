import { VerifyEmail } from "@/components/auth/LinkLanding";

export default async function Page({ searchParams }: PageProps<"/verify-email">) {
  const { code } = await searchParams;
  return <VerifyEmail code={typeof code === "string" ? code : ""} />;
}
