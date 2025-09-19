import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/navbar.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Members from "./pages/Members.jsx";
import Bands from "./pages/Bands.jsx";
import BandDetail from "./pages/BandDetail.jsx";      // ✅ ถ้าดูรายละเอียดวง
import Schedules from "./pages/Schedules.jsx";
import AddSchedule from "./pages/AddSchedules.jsx";  // ✅ หน้าเพิ่มตาราง
import AddBand from "./pages/AddBands.jsx";  // ✅ หน้าเพิ่มวงดนตรี
import Finances from "./pages/Finances.jsx";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 p-4 max-w-6xl mx-auto">
        <Routes>
          <Route path="/" element={<Home />} />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/members" element={<Members />} />

          <Route path="/bands" element={<Bands />} />
          <Route path="/bands/:id" element={<BandDetail />} />   {/* ✅ ดูรายละเอียดวง */}

          <Route path="/schedules" element={<Schedules />} />
          <Route path="/schedules/add" element={<AddSchedule />} /> {/* ✅ หน้าเพิ่มตาราง */}
          <Route path="/add-band" element={<AddBand />} /> {/* ✅ หน้าเพิ่มวงดนตรี */}
          <Route path="/finances" element={<Finances />} />
          

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
