import { redirect } from "next/navigation";

export default function LogSearchLoginRedirectPage() {
  redirect("https://my.opsway.eu/login?returnTo=https%3A%2F%2Flogs.opsway.eu");
}
