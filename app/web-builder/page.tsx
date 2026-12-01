import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import WebBuilderStudio from "@/components/web-builder-studio";
import { authOptions } from "@/lib/auth-options";

export const dynamic = "force-dynamic";

export default async function WebBuilderPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");
  return <WebBuilderStudio />;
}
