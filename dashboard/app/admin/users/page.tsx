import { createAdminSupabaseClient } from "@/lib/supabase/server";

export const metadata = { title: "Users — Admin" };

export default async function UsersPage() {
  const supabase = createAdminSupabaseClient();

  const { data: users } = await supabase
    .from("users")
    .select("id, email, role, created_at, clients(name, slug)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500">
            To invite a user: use the Supabase Auth dashboard → Invite user, then assign their client_id in the
            users table.
          </p>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 text-sm text-amber-700">
        <strong>How to invite a client:</strong> In Supabase Dashboard → Authentication → Users → Invite User.
        They'll receive an email to set their password. After confirming, their row appears here — set their
        client_id to assign them to a client.
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-left">Email</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-left">Role</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-left">Client</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-left">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(users ?? []).map((u) => {
              const client = u.clients as { name: string; slug: string } | null;
              return (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm text-gray-900">{u.email}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      u.role === "admin" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-600"
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {client ? client.name : <span className="text-gray-400">Unassigned</span>}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-400">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                </tr>
              );
            })}
            {(users ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="py-12 text-center text-sm text-gray-400">No users yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
