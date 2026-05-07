import { notFound } from "next/navigation";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { SyncStatusBar } from "@/components/dashboard/SyncStatusBar";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import Link from "next/link";

interface ClientLayoutProps {
  children:   React.ReactNode;
  params:     Promise<{ client: string }>;
}

export default async function ClientLayout({ children, params }: ClientLayoutProps) {
  const { client: slug } = await params;

  const supabase = createAdminSupabaseClient();
  const { data: clientRow } = await supabase
    .from("clients")
    .select("id, name, status")
    .eq("slug", slug)
    .single();

  if (!clientRow || clientRow.status !== "active") {
    notFound();
  }

  const authClient = await createServerSupabaseClient();
  const { data: { user } } = await authClient.auth.getUser();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top navigation bar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          {/* Brand + client name */}
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="font-semibold text-gray-900 text-sm">{clientRow.name}</span>
          </div>

          {/* Right side: sync status + logout */}
          <div className="flex items-center gap-4">
            <SyncStatusBar clientId={clientRow.id} />
            <form action="/auth/logout" method="POST">
              <button type="submit" className="text-sm text-gray-500 hover:text-gray-700 transition-colors">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
