// src/pages/Bands.jsx
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";

export default function Bands() {
  const [bands, setBands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError("");

        // ✅ เรียก endpoint ให้ตรง backend
        const res = await fetch(`${API.BASE}/api/bands/getAllBands`, API.withCreds);

        // ถ้ายังไม่ล็อกอิน → 401
        if (res.status === 401) {
          setError("กรุณาเข้าสู่ระบบก่อน");
          setBands([]);
          // เด้งไปหน้า login
          navigate("/login", { replace: true });
          return;
        }

        if (!res.ok) {
          throw new Error("โหลดข้อมูลวงไม่สำเร็จ");
        }

        const data = await res.json();
        if (!alive) return;

        // ✅ backend ส่ง { message, bands, total }
        setBands(Array.isArray(data?.bands) ? data.bands : []);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "เกิดข้อผิดพลาด");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [navigate]);

  if (loading) return <div className="p-6 text-center text-gray-500">กำลังโหลด...</div>;
  if (error) return <div className="p-6 text-center text-red-500">{error}</div>;

  return (
    <div className="min-h-screen py-10 px-6" style={{ backgroundColor: '#F7F3EB' }}>
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center px-4 py-2 bg-white bg-opacity-60 rounded-full text-sm text-amber-800 mb-4 backdrop-blur-sm">
              <span className="w-2 h-2 bg-amber-600 rounded-full mr-2"></span>
              รายชื่อวงดนตรี
            </div>
            <h1 className="text-4xl font-bold text-amber-900 mb-2">วงดนตรี Music Club</h1>
            <p className="text-lg text-amber-700">รวมวงดนตรีทุกแนวในชมรม</p>
          </div>
          <div className="flex justify-center">
            <button
              onClick={() => navigate("/add-band")}
              className="rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-3 text-sm font-medium text-white hover:opacity-90 transition-all shadow-lg flex items-center gap-2"
            >
              ➕ เพิ่มวงดนตรี
            </button>
          </div>
        </div>

        {/* List */}
        {bands.length === 0 ? (
          <div className="text-center text-amber-600 text-lg">ยังไม่มีวงดนตรี</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {bands.map((b, i) => (
              <div
                key={b.id}
                className={`bg-white bg-opacity-80 backdrop-blur-sm rounded-2xl shadow-xl border border-amber-200 p-7 flex flex-col transition-all ${i % 2 === 0 ? 'bg-white bg-opacity-40' : 'bg-amber-50 bg-opacity-30'}`}
              >
                <h2 className="text-xl font-bold text-amber-900 mb-1 flex items-center gap-2">
                  <span>🎸</span> {b.name}
                </h2>
                <p className="text-sm text-amber-700 mb-2">ก่อตั้ง: <span className="font-semibold text-amber-800">{b.year ?? "-"}</span></p>
                <p className="text-sm text-amber-800 mb-4 line-clamp-3">
                  {b.description || "ไม่มีคำอธิบาย"}
                </p>

                <div className="mt-auto flex items-center justify-between text-xs text-amber-700">
                  <span>
                    สร้างเมื่อ{" "}
                    {b.created_at
                      ? new Date(b.created_at).toLocaleDateString("th-TH")
                      : "-"}
                  </span>
                  <Link
                    to={`/bands/${b.id}`}
                    className="text-amber-800 hover:underline font-medium flex items-center gap-1"
                  >
                    <span>🔎</span> ดูรายละเอียด
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
