// src/pages/Schedules.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";

// แปลงวันเวลาให้อ่านง่ายแบบ th-TH
function formatDateTime(date, time) {
  if (!date && !time) return "-";
  try {
    const d = new Date(`${date || ""}T${(time || "00:00").padStart(5, "0")}:00`);
    return d.toLocaleString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return `${date || "-"} ${time || ""}`.trim();
  }
}

// รองรับหลายชื่อคีย์จาก backend ต่างเวอร์ชัน แล้ว normalize ให้เป็นรูปเดียว
function normalizeItem(it) {
  return {
    id: it.id ?? it.schedule_id ?? `${it.date || it.start_date}-${it.time || it.start_time}-${it.activity || it.title || it.event_name || "activity"}`,
    activity: it.activity ?? it.title ?? it.event_name ?? "กิจกรรม",
    date: it.date ?? it.start_date ?? it.startDate ?? null,
    time: it.time ?? it.start_time ?? it.startTime ?? null,
    location: it.location ?? it.place ?? null,
    status: (it.status ?? it.state ?? "planned").toLowerCase(),
    // บาง backend join วงมาให้เป็นชื่อคอลัมน์ต่างกัน
    band_name: it.band_name ?? it.bandName ?? it.band ?? null,
  };
}

export default function Schedules() {
  const navigate = useNavigate();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // ฟิลเตอร์
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  async function load() {
    try {
      setLoading(true);
      setErr("");

      // ✅ เรียกหลังบ้าน /api/schedules ด้วย cookie (session)
      const res = await fetch(`${API.BASE}/api/schedules`, API.withCreds);

      if (res.status === 401) {
        // ยังไม่ล็อกอิน
        navigate("/login", { replace: true });
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || "โหลดข้อมูลตารางกิจกรรมไม่สำเร็จ");
      }

      const data = await res.json();

      // รองรับทั้งกรณีเป็น array ตรง ๆ หรือมี {schedules: [...]}
      const raw = Array.isArray(data) ? data : (Array.isArray(data?.schedules) ? data.schedules : []);
      const norm = raw.map(normalizeItem);

      setSchedules(norm);
    } catch (e) {
      setErr(e.message || "เกิดข้อผิดพลาด");
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return schedules.filter((s) => {
      const matchKw =
        !kw ||
        s.activity?.toLowerCase().includes(kw) ||
        s.location?.toLowerCase().includes(kw) ||
        s.band_name?.toLowerCase().includes(kw);
      const matchStatus = statusFilter === "all" ? true : (s.status || "planned") === statusFilter;
      return matchKw && matchStatus;
    });
  }, [schedules, q, statusFilter]);

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-6">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">ตารางกิจกรรม</h1>
            <p className="text-sm text-gray-600">ตารางซ้อมและแสดงของวงดนตรีทั้งหมด</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหากิจกรรม/สถานที่/วงดนตรี"
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">ทั้งหมด</option>
              <option value="planned">วางแผน</option>
              <option value="done">เสร็จสิ้น</option>
              <option value="canceled">ยกเลิก</option>
            </select>
            <button
              onClick={load}
              className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
            >
              รีเฟรช
            </button>
<button
onClick={() => navigate("/schedules/add")}

  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
>
  + เพิ่มตาราง
</button>

          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="py-10 text-center text-gray-500">กำลังโหลด...</div>
        ) : err ? (
          <div className="py-10 text-center text-rose-600">{err}</div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-gray-500">ไม่พบข้อมูล</div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  <th className="px-5 py-3">กิจกรรม</th>
                  <th className="px-5 py-3">วงดนตรี</th>
                  <th className="px-5 py-3">วันเวลา</th>
                  <th className="px-5 py-3">สถานที่</th>
                  <th className="px-5 py-3">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="text-sm text-gray-700">
                    <td className="px-5 py-3">{s.activity}</td>
                    <td className="px-5 py-3">{s.band_name || "-"}</td>
                    <td className="px-5 py-3">{formatDateTime(s.date, s.time)}</td>
                    <td className="px-5 py-3">{s.location || "-"}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          (s.status || "planned") === "done"
                            ? "bg-emerald-100 text-emerald-700"
                            : (s.status || "planned") === "canceled"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {s.status || "planned"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
