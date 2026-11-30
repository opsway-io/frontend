import { redirect } from "next/navigation";

export default function LogSearchMcpSetupRedirectPage() {
  redirect("/?view=mcp");
}
