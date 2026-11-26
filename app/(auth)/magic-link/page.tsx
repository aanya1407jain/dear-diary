import { MagicLink } from "@/components/auth/LinkLanding";

export default async function Page({ searchParams }: PageProps<"/magic-link">) {
  const { code } = await searchParams;
  return <MagicLink code={typeof code === "string" ? code : ""} />;
}
