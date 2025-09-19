import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import API from "../api";

export default function Navbar() {
  const { pathname } = useLocation();
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("mc_user");
    return stored ? JSON.parse(stored) : null;
  });
  const navigate = useNavigate();

  // ดึงข้อมูล user ล่าสุด
  async function fetchMe() {
    try {
      const res = await fetch(`${API.BASE}/api/auth/me`, API.withCreds);
      if (res.ok) {
        const data = await res.json();
        if (data?.user) {
          setUser(data.user);
          localStorage.setItem("mc_user", JSON.stringify(data.user));
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }

  useEffect(() => {
    fetchMe();
  }, [pathname]); // รีเฟรชทุกครั้งที่เส้นทางเปลี่ยน

  useEffect(() => {
    function syncUser() {
      const stored = localStorage.getItem("mc_user");
      setUser(stored ? JSON.parse(stored) : null);
    }
    window.addEventListener("storage", syncUser);
    return () => window.removeEventListener("storage", syncUser);
  }, []);

  async function handleLogout() {
    try {
      await fetch(`${API.BASE}/api/auth/logout`, { method: "POST", ...API.withCreds });
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      localStorage.removeItem("mc_authed");
      localStorage.removeItem("mc_user");
      setUser(null);
      navigate("/login", { replace: true });
    }
  }

  const active = ({ isActive }) =>
    "relative px-3 py-2 text-sm font-medium transition " +
    (isActive
      ? "text-amber-800 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-amber-700"
      : "text-amber-700 hover:text-amber-900");

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md border-b border-amber-200 shadow-sm" style={{ backgroundColor: 'rgba(247, 243, 235, 0.95)' }}>
      <div className="mx-auto max-w-7xl px-6 py-3 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 font-bold text-xl text-amber-900">
          <div className="w-8 h-8 flex items-center justify-center rounded-full bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold shadow-lg">
            M
          </div>
          <span>Music Club</span>
        </Link>

        {/* Menu */}
        <nav className="hidden md:flex gap-6">
          <NavLink to="/" className={active}>หน้าหลัก</NavLink>
          <NavLink to="/members" className={active}>สมาชิก</NavLink>
          <NavLink to="/bands" className={active}>วง</NavLink>
          <NavLink to="/schedules" className={active}>ตารางกิจกรรม</NavLink>
          <NavLink to="/documents" className={active}>เอกสาร</NavLink>
          <NavLink to="/finances" className={active}>การเงิน</NavLink>
        </nav>

        {/* Actions */}
        {user ? (
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-amber-800">
              👋 {user.first_name || user.email}
            </span>
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 text-white text-sm font-medium hover:opacity-90 transition shadow-lg"
            >
              ออกจากระบบ
            </button>
          </div>
        ) : pathname === "/login" ? (
          <Link
            to="/register"
            className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 text-white text-sm font-medium hover:opacity-90 transition shadow-lg"
          >
            สมัครสมาชิก
          </Link>
        ) : (
          <Link
            to="/login"
            className="px-4 py-2 rounded-full bg-amber-900 text-white text-sm font-medium hover:bg-amber-800 transition shadow-lg"
          >
            เข้าสู่ระบบ
          </Link>
        )}
      </div>
    </header>
  );
}