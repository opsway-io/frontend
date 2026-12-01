import { redirect } from "next/navigation";

export default function LogSearchBillingRedirectPage() {
  redirect("https://my.opsway.eu/billing?product=log_search");
}
