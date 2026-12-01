import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import HomeWelcome from "@/components/home-welcome";
import { authOptions } from "@/lib/auth-options";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  return (
    <HomeWelcome
      initialAccount={{
        id: session.user.id,
        name: session.user.name ?? null,
        email: session.user.email ?? null,
        image: null,
      }}
    />
  );
}
