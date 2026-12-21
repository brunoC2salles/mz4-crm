import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ADMIN_EMAIL } from "@/lib/supabase/config";
import { Nav } from "@/components/Nav";

export const dynamic = "force-dynamic";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (user?.email?.toLowerCase() !== ADMIN_EMAIL) redirect("/login");

  return (
    <div className="min-h-svh md:flex">
      <Nav />
      <main className="flex-1 min-w-0 px-4 pt-5 pb-24 md:px-8 md:pt-8 md:pb-10">{children}</main>
    </div>
  );
}
