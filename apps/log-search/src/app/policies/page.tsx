import { redirect } from "next/navigation";

export default function LogSearchPoliciesRedirectPage() {
  redirect("/?view=policies");
}
