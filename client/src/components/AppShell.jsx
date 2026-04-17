import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, FileCheck, LayoutDashboard, LogOut, MapPinned, Shield, UserRound, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function navClass({ isActive }) {
  return `flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
    isActive ? 'bg-sky/30 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
  }`;
}

export default function AppShell() {
  const { isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();

  const userNav = [
    { to: '/dashboard', icon: <LayoutDashboard size={16} />, label: 'Dashboard' },
    { to: '/claims', icon: <FileCheck size={16} />, label: 'Claims' },
    { to: '/plans', icon: <Shield size={16} />, label: 'Plans' },
    { to: '/risk-map', icon: <MapPinned size={16} />, label: 'Risk Map' },
    { to: '/notifications', icon: <Bell size={16} />, label: 'Notifications' },
  ];

  const adminNav = [
    { to: '/admin', icon: <LayoutDashboard size={16} />, label: 'Admin Dashboard' },
    { to: '/admin/claims', icon: <FileCheck size={16} />, label: 'Claims Monitor' },
    { to: '/admin/risk-map', icon: <MapPinned size={16} />, label: 'Risk Map' },
    { to: '/admin/fraud-alerts', icon: <Shield size={16} />, label: 'Fraud Alerts' },
    { to: '/admin/users', icon: <Users size={16} />, label: 'User Management' },
  ];

  const navItems = isAdmin ? adminNav : userNav;

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-ink via-tide to-[#051621] text-slate-100">
      <div className="mx-auto flex w-full max-w-[1400px] gap-4 px-4 py-5 md:px-6">
        <aside className="hidden w-64 shrink-0 rounded-2xl border border-sky/20 bg-[#081d2e]/90 p-4 md:block">
          <div className="mb-8 flex items-center gap-2">
            <div className="rounded-lg bg-mint/20 p-2 text-mint">
              <Shield size={20} />
            </div>
            <div>
              <p className="font-semibold">GigShield AI</p>
              <p className="text-xs text-slate-400">Parametric Insurance</p>
            </div>
          </div>

          <nav className="space-y-2">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={navClass} end={item.to === '/admin' || item.to === '/dashboard'}>
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-200">
              <UserRound size={14} />
              {user?.name}
            </div>
            <p className="text-slate-400">{user?.email}</p>
            <button
              type="button"
              onClick={onLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-ember/80 px-3 py-2 font-medium text-white transition hover:bg-ember"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </aside>

        <main className="w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
