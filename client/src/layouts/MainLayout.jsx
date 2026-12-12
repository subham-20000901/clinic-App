import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";

// The frame around every page: navbar on top, page content in the middle, footer below
const MainLayout = () => {
  const location = useLocation();
  const isHome = location.pathname === "/";

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      {!isHome && (
        <footer className="border-t border-brand-100 bg-white/80 py-5 text-center text-xs text-slate-500">
          CareClinic <span className="mx-1 text-brand-400">•</span> demo project. Uses dummy data only.
        </footer>
      )}
    </div>
  );
};

export default MainLayout;
