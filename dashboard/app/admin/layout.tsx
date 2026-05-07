import Link from "next/link";
import { LayoutDashboardIcon, UsersIcon, RefreshCwIcon, LogOutIcon } from "lucide-react";

const navItems = [
  { href: "/admin",         label: "Overview",  icon: LayoutDashboardIcon },
  { href: "/admin/clients", label: "Clients",   icon: UsersIcon           },
  { href: "/admin/sync",    label: "Sync",      icon: RefreshCwIcon       },
  { href: "/admin/users",   label: "Users",     icon: UsersIcon           },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col">
        {/* Logo */}
        <div className="px-4 h-14 flex items-center border-b border-gray-200">
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center mr-2.5">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <span className="font-semibold text-gray-900 text-sm">Admin Panel</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-600
                         hover:bg-gray-100 hover:text-gray-900 transition-colors group"
            >
              <Icon className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-gray-200">
          <form action="/auth/logout" method="POST">
            <button
              type="submit"
              className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm
                         text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
            >
              <LogOutIcon className="w-4 h-4" />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto bg-gray-50">
        <div className="max-w-6xl mx-auto px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
