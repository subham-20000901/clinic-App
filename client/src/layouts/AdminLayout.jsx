import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const linkBase = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition";
const linkClass = ({ isActive }) =>
  `${linkBase} ${isActive ? "bg-brand-100 text-brand-800" : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"}`;

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-brand-50/40">
      <div className="mx-auto flex max-w-[1400px] gap-6 px-4 py-6 sm:px-6">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-6 rounded-2xl border border-brand-100 bg-white/90 p-4 shadow-soft">
            <Link to="/" className="flex items-center gap-2 px-2 py-1">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-300 text-sm font-bold text-brand-900">CC</span>
              <div>
                <p className="text-base font-bold text-brand-800">CareClinic</p>
                <p className="text-[11px] text-slate-500">Admin console</p>
              </div>
            </Link>
            <nav className="mt-6 space-y-1">
              <NavLink to="/admin" end className={linkClass}>Overview</NavLink>
              <NavLink to="/admin/doctors" className={linkClass}>Doctors</NavLink>
              <NavLink to="/admin/users" className={linkClass}>Users & Staff</NavLink>
              <NavLink to="/admin/appointments" className={linkClass}>Appointments</NavLink>
              <NavLink to="/admin/analytics" className={linkClass}>Analytics</NavLink>
              <NavLink to="/admin/waitlist" className={linkClass}>Waitlist</NavLink>
              <NavLink to="/admin/audit-logs" className={linkClass}>Audit Logs</NavLink>
              <NavLink to="/admin/settings" className={linkClass}>Settings</NavLink>
            </nav>
            <div className="mt-6 rounded-xl bg-brand-50 p-3">
              <p className="text-sm font-medium text-slate-800">{user?.name}</p>
              <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
              <button onClick={handleLogout} className="btn-secondary mt-3 w-full">Logout</button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-white/90 px-4 py-3 shadow-soft lg:hidden">
            <Link to="/admin" className="font-bold text-brand-800">CareClinic Admin</Link>
            <button onClick={handleLogout} className="btn-secondary px-3 py-1.5">Logout</button>
          </div>
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {[
              ["/admin", "Overview"],
              ["/admin/doctors", "Doctors"],
              ["/admin/users", "Users"],
              ["/admin/appointments", "Appointments"],
              ["/admin/analytics", "Analytics"],
              ["/admin/waitlist", "Waitlist"],
              ["/admin/audit-logs", "Audit"],
              ["/admin/settings", "Settings"],
            ].map(([to, label]) => (
              <NavLink key={to} to={to} end={to === "/admin"} className={({ isActive }) => `whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${isActive ? "bg-brand-600 text-white" : "bg-white text-slate-600 border border-brand-100"}`}>
                {label}
              </NavLink>
            ))}
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
