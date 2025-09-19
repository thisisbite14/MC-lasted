// src/pages/bands/AddBand.jsx
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function AddBand() {
  const navigate = useNavigate();

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000";
  const endpoint = `${API_BASE}/api/bands`;

  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const [form, setForm] = useState({
    name: "",
    year: currentYear,
    description: "",
  });
  const [errors, setErrors] = useState({});
  const [serverMsg, setServerMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "กรุณากรอกชื่อวง";
    if (form.year === "" || isNaN(Number(form.year))) {
      e.year = "กรุณากรอกปีที่จัดตั้งเป็นตัวเลข";
    } else {
      const y = Number(form.year);
      if (y < 1900 || y > currentYear + 10) {
        e.year = `ปีที่จัดตั้งต้องอยู่ระหว่าง 1900 - ${currentYear + 10}`;
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: name === "year" ? value.replace(/\D/g, "") : value }));
    if (serverMsg) setServerMsg("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setServerMsg("");
    try {
      const payload = {
        name: form.name.trim(),
        year: Number(form.year),
        description: form.description.trim() || null,
      };

      const { data } = await axios.post(endpoint, payload, {
        withCredentials: true, // สำคัญสำหรับ session auth
      });

      // สำเร็จ: ไปหน้า list หรือรายละเอียดตามที่คุณต้องการ
      // ตัวอย่าง: กลับไปหน้ารายการวง
      navigate("/bands", { state: { flash: data.message || "เพิ่มวงดนตรีสำเร็จ" } });
    } catch (err) {
      // แสดงข้อความจากเซิร์ฟเวอร์ถ้ามี
      const msg =
        err?.response?.data?.message ||
        (err?.response?.status === 403
          ? "คุณไม่มีสิทธิ์เพิ่มวง (ต้องเป็นผู้ดูแลหรือกรรมการ)"
          : "เกิดข้อผิดพลาดในระบบ");
      setServerMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    "block w-full rounded-xl border border-gray-300 bg-white/80 px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

  return (
    <div className="min-h-screen py-10 px-2 flex items-center justify-center" style={{ backgroundColor: '#F7F3EB' }}>
      <div className="w-full max-w-2xl mx-auto">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center px-4 py-2 bg-white bg-opacity-60 rounded-full text-sm text-amber-800 mb-4 backdrop-blur-sm">
            <span className="w-2 h-2 bg-amber-600 rounded-full mr-2"></span>
            เพิ่มวงดนตรี
          </div>
          <h1 className="text-3xl font-bold text-amber-900 mb-2 flex items-center justify-center gap-2">
            <span>🎸</span> เพิ่มวงดนตรี
          </h1>
          <p className="text-lg text-amber-700">กรอกข้อมูลเพื่อสร้างวงดนตรีใหม่</p>
        </div>
        <div className="rounded-2xl bg-white bg-opacity-80 backdrop-blur-sm shadow-xl border border-amber-200 p-8">
          <form onSubmit={handleSubmit} className="space-y-7">
            {/* ชื่อวง */}
            <div>
              <label className="mb-2 block font-medium text-amber-900">ชื่อวง <span className="text-red-600">*</span></label>
              <input
                type="text"
                name="name"
                placeholder="เช่น MC Acoustic"
                className={inputCls + " shadow-sm focus:shadow-lg border-amber-300 text-amber-900 placeholder-amber-600"}
                value={form.name}
                onChange={handleChange}
                maxLength={100}
              />
              {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
            </div>

            {/* ปีที่จัดตั้ง */}
            <div>
              <label className="mb-2 block font-medium text-amber-900">ปีที่จัดตั้ง <span className="text-red-600">*</span></label>
              <input
                type="text"
                name="year"
                placeholder={`${currentYear}`}
                className={inputCls + " shadow-sm focus:shadow-lg border-amber-300 text-amber-900 placeholder-amber-600"}
                value={form.year}
                onChange={handleChange}
                inputMode="numeric"
                pattern="\d*"
              />
              {errors.year && <p className="mt-1 text-sm text-red-600">{errors.year}</p>}
              <p className="mt-1 text-xs text-amber-700">ช่วงที่ยอมรับ: 1900 - {currentYear + 10}</p>
            </div>

            {/* คำอธิบาย */}
            <div>
              <label className="mb-2 block font-medium text-amber-900">คำอธิบาย (ไม่บังคับ)</label>
              <textarea
                name="description"
                placeholder="รายละเอียดสั้นๆ เกี่ยวกับวงนี้ เช่น แนวเพลง สมาชิก ฯลฯ"
                rows={4}
                className={inputCls + " shadow-sm focus:shadow-lg border-amber-300 text-amber-900 placeholder-amber-600"}
                value={form.description}
                onChange={handleChange}
                maxLength={500}
              />
              <p className="mt-1 text-xs text-amber-700">{form.description.length}/500</p>
            </div>

            {/* Server message */}
            {serverMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 text-center">
                {serverMsg}
              </div>
            )}

            <div className="flex items-center gap-4 justify-center mt-6">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-2.5 font-semibold text-white shadow-lg hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 transition-all"
              >
                {loading ? (
                  <span className="flex items-center gap-2"><span className="animate-spin">⏳</span> กำลังบันทึก...</span>
                ) : (
                  <span className="flex items-center gap-2"><span>💾</span> บันทึก</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate("/bands")}
                className="rounded-xl border border-amber-300 bg-white px-6 py-2.5 font-semibold text-amber-900 hover:bg-amber-50 shadow"
              >
                ยกเลิก
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
