import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

// Root page: redirect admin to /admin, clients to their dashboard.
export default async function RootPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const admin = createAdminSupabaseClient();
  const { data: appUser } = await admin
    .from("users")
    .select("role, client_id, clients(slug)")
    .eq("auth_uid", user.id)
    .single();

  if (!appUser) redirect("/auth/login");

  if (appUser.role === "admin") {
    redirect("/admin");
  }

  // Client user — redirect to their dashboard
  const clientSlug = (appUser.clients as { slug: string } | null)?.slug;
  if (clientSlug) {
    redirect(`/${clientSlug}/dashboard`);
  }

  // No client assigned yet — show a holding page
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center max-w-md px-4">
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">
          Dashboard Not Ready
        </h1>
        <p className="text-gray-500">
          Your dashboard is being set up. Please contact your administrator.
        </p>
      </div>
    </main>
  );
}
