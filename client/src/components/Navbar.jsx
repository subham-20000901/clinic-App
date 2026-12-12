import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false); // for the mobile menu

  // Different links for different people
  let links = [
    { to: "/login", label: "Login" },
    { to: "/register", label: "Register" },
  ];
  if (user && user.role === "patient") {
    links = [
      { to: "/patient", label: "Dashboard" },
      { to: "/patient/book", label: "Book Appointment" },
      { to: "/patient/appointments", label: "My Appointments" },
      { to: "/patient/notifications", label: "Notifications" },
    ];
  }
  if (user && user.role === "staff") {
    links = [
      { to: "/staff", label: "Dashboard" },
      { to: "/staff/notifications", label: "Notifications" },
    ];
  }
  if (user && user.role === "admin") {
    links = [
      { to: "/admin", label: "Admin Console" },
      { to: "/staff", label: "Queue" },
      { to: "/staff/notifications", label: "Notifications" },
    ];
  }

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-md px-2 py-1 text-sm font-medium transition ${
      isActive
        ? "bg-brand-100 text-brand-800"
        : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
    }`;

  return (
    <header className="sticky top-0 z-20 border-b border-brand-100 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-300 text-sm font-bold text-brand-900 shadow-sm">
            CC
          </span>
          <span className="text-xl font-bold tracking-tight text-brand-800">
            Care<span className="text-brand-600">Clinic</span>
          </span>
        </Link>

        {/* Menu button: visible only on small screens */}
        <button
          type="button"
          className="rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-sm font-medium text-brand-800 hover:bg-brand-50 md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>

        {/* On small screens it is shown only when menuOpen is true. On md+ it is always shown. */}
        <div
          className={`${
            menuOpen ? "flex" : "hidden"
          } w-full flex-col gap-3 pt-4 md:flex md:w-auto md:flex-row md:items-center md:gap-4 md:pt-0`}
        >
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className={navLinkClass}
            >
              {link.label}
            </NavLink>
          ))}

          {user && (
            <div className="flex flex-col gap-3 border-t border-brand-100 pt-3 md:ml-2 md:flex-row md:items-center md:border-0 md:pt-0">
              <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                <span className="h-2 w-2 rounded-full bg-brand-400" />
                {user.name}
                <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium capitalize text-brand-800">
                  {user.role}
                </span>
              </span>
              <button type="button" onClick={handleLogout} className="btn-secondary">
                Logout
              </button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
