import { redirect } from "next/navigation";

export default async function LogSearchSettingsTabRedirectPage({
  params,
}: {
  params: Promise<{ tab: string }>;
}) {
  const { tab } = await params;
  if (tab === "billing" || tab === "usage") {
    redirect("https://my.opsway.eu/billing?product=log_search");
  }
  if (tab === "ai-agent") {
    redirect("https://agents.opsway.eu/?tab=policies");
  }
  const canonicalTab =
    tab === "integrations" || tab === "api-keys" ? tab : "general";
  redirect(`https://my.opsway.eu/settings/${canonicalTab}`);
}
