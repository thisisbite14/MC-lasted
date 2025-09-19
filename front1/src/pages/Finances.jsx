// src/pages/finances/Finances.jsx
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Pencil, Trash2, Plus, X, Filter, RefreshCcw } from "lucide-react";

/* ========= Config & Utils ========= */
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000";
const endpoint = `${API_BASE}/api/finances`;

const fmtMoney = (n) =>
  Number(n || 0).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const classBadge = (type) =>
  type === "รายรับ"
    ? "inline-flex items-center rounded-full bg-green-100 text-green-700 px-2.5 py-0.5 text-xs font-medium"
    : "inline-flex items-center rounded-full bg-rose-100 text-rose-700 px-2.5 py-0.5 text-xs font-medium";

const todayISO = () => new Date().toISOString().slice(0, 10);

/* ========= Page ========= */
export default function Finances() {
  /* Tabs: list | summary */
  const [tab, setTab] = useState("list");

  /* Global states */
  const [loading, setLoading] = useState(false);
  const [finances, setFinances] = useState([]);
  const [serverMsg, setServerMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  /* Filters */
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  /* Form (add/edit) */
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    type: "รายรับ",
    category: "",
    amount: "",
    date: todayISO(),
    description: "",
    attachment: "",
  });

  /* Delete confirm */
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });

  /* Summary */
  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const [year, setYear] = useState(String(currentYear));
  const [summary, setSummary] = useState([]);

  /* Inline axios instance */
  const http = axios.create({ baseURL: API_BASE });
  http.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  /* ========= Fetchers ========= */
  const fetchList = async () => {
    setLoading(true);
    setErrorMsg("");
    setServerMsg("");
    try {
      const { data } = await http.get(`${endpoint}/`);
      setFinances(data.finances || []);
      setServerMsg(data.message || "");
    } catch (e) {
      setErrorMsg(e?.response?.data?.message || "โหลดข้อมูลล้มเหลว");
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    setLoading(true);
    setErrorMsg("");
    setServerMsg("");
    try {
      const { data } = await http.get(`${endpoint}/summary/monthly/${year}`);
      setSummary(data.summary || []);
      setServerMsg(data.message || "");
    } catch (e) {
      setErrorMsg(e?.response?.data?.message || "โหลดสรุปล้มเหลว");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === "list") fetchList();
  }, [tab]);

  useEffect(() => {
    if (tab === "summary") fetchSummary();
  }, [tab, year]);

  /* ========= Derived ========= */
  const filtered = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    return finances.filter((r) => {
      const matchQ =
        !qLower ||
        r.category?.toLowerCase().includes(qLower) ||
        r.description?.toLowerCase().includes(qLower);
      const matchType = typeFilter === "all" || r.type === typeFilter;
      const matchFrom = !dateFrom || r.date >= dateFrom;
      const matchTo = !dateTo || r.date <= dateTo;
      return matchQ && matchType && matchFrom && matchTo;
    });
  }, [finances, q, typeFilter, dateFrom, dateTo]);

  const totals = useMemo(() => {
    const income = filtered.filter((f) => f.type === "รายรับ").reduce((s, x) => s + Number(x.amount), 0);
    const expense = filtered.filter((f) => f.type === "รายจ่าย").reduce((s, x) => s + Number(x.amount), 0);
    return { income, expense, balance: income - expense };
  }, [filtered]);

  /* ========= Form actions ========= */
  const resetForm = () => {
    setForm({
      type: "รายรับ",
      category: "",
      amount: "",
      date: todayISO(),
      description: "",
      attachment: "",
    });
    setEditingId(null);
  };

  const openAdd = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = async (id) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const { data } = await http.get(`${endpoint}/${id}`);
      const f = data.finance;
      setForm({
        type: f.type,
        category: f.category,
        amount: String(f.amount),
        date: f.date?.slice(0, 10),
        description: f.description || "",
        attachment: f.attachment || "",
      });
      setEditingId(id);
      setShowForm(true);
    } catch (e) {
      setErrorMsg(e?.response?.data?.message || "ดึงข้อมูลไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  const submitForm = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setServerMsg("");
    const payload = { ...form, amount: Number(form.amount) };
    try {
      if (editingId) {
        await http.put(`${endpoint}/${editingId}`, payload);
        setServerMsg("อัปเดตรายการสำเร็จ");
      } else {
        await http.post(`${endpoint}/add`, payload);
        setServerMsg("เพิ่มรายการสำเร็จ");
      }
      setShowForm(false);
      await fetchList();
    } catch (e) {
      setErrorMsg(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  /* ========= Delete ========= */
  const askDelete = (id) => setConfirmDelete({ open: true, id });
  const cancelDelete = () => setConfirmDelete({ open: false, id: null });

  const doDelete = async () => {
    if (!confirmDelete.id) return;
    setLoading(true);
    setErrorMsg("");
    setServerMsg("");
    try {
      await http.delete(`${endpoint}/${confirmDelete.id}`);
      setServerMsg("ลบรายการสำเร็จ");
      setConfirmDelete({ open: false, id: null });
      await fetchList();
    } catch (e) {
      setErrorMsg(e?.response?.data?.message || "ลบไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  /* ========= UI ========= */
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">การเงิน (Finances)</h1>
          <p className="text-gray-600">บันทึก/จัดการรายรับรายจ่ายและดูสรุปรายเดือน</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab("list")}
            className={`rounded-lg px-3 py-2 text-sm font-medium border ${
              tab === "list" ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-700 border-gray-200"
            }`}
          >
            รายการ
          </button>
          <button
            onClick={() => setTab("summary")}
            className={`rounded-lg px-3 py-2 text-sm font-medium border ${
              tab === "summary" ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-700 border-gray-200"
            }`}
          >
            สรุปรายเดือน
          </button>
          {tab === "list" && (
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-white text-sm font-medium hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> เพิ่มรายการ
            </button>
          )}
        </div>
      </div>

      {/* Alerts */}
      {(serverMsg || errorMsg) && (
        <div className="mb-4 space-y-2">
          {serverMsg && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-green-800">{serverMsg}</div>
          )}
          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-rose-800">{errorMsg}</div>
          )}
        </div>
      )}

      {/* ========== LIST TAB ========== */}
      {tab === "list" && (
        <>
          {/* Filters */}
          <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-5">
            <div className="col-span-2">
              <label className="mb-1 block text-sm text-gray-600">ค้นหา (หมวด/คำอธิบาย)</label>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="เช่น ค่าสถานที่, สนับสนุนชมรม"
                className="w-full rounded-lg border border-gray-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-gray-600">ประเภท</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2"
              >
                <option value="all">ทั้งหมด</option>
                <option value="รายรับ">รายรับ</option>
                <option value="รายจ่าย">รายจ่าย</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm text-gray-600">ตั้งแต่วันที่</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-gray-600">ถึงวันที่</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2"
              />
            </div>
          </div>

          {/* Totals */}
          <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">รายรับ (หลังฟิลเตอร์)</p>
              <p className="mt-1 text-2xl font-semibold text-green-600">{fmtMoney(totals.income)} ฿</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">รายจ่าย (หลังฟิลเตอร์)</p>
              <p className="mt-1 text-2xl font-semibold text-rose-600">{fmtMoney(totals.expense)} ฿</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">คงเหลือ (หลังฟิลเตอร์)</p>
              <p className={`mt-1 text-2xl font-semibold ${totals.balance >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                {fmtMoney(totals.balance)} ฿
              </p>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">วันที่</th>
                  <th className="px-4 py-3 text-left font-medium">ประเภท</th>
                  <th className="px-4 py-3 text-left font-medium">หมวดหมู่</th>
                  <th className="px-4 py-3 text-right font-medium">จำนวนเงิน</th>
                  <th className="px-4 py-3 text-left font-medium">คำอธิบาย</th>
                  <th className="px-4 py-3 text-left font-medium">ไฟล์แนบ</th>
                  <th className="px-4 py-3 text-right font-medium">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td className="px-4 py-6 text-center text-gray-500" colSpan={7}>
                      กำลังโหลด...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-center text-gray-500" colSpan={7}>
                      ไม่พบรายการ
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className="px-4 py-3 whitespace-nowrap">{r.date?.slice(0, 10)}</td>
                      <td className="px-4 py-3">
                        <span className={classBadge(r.type)}>{r.type}</span>
                      </td>
                      <td className="px-4 py-3">{r.category}</td>
                      <td className="px-4 py-3 text-right font-medium">{fmtMoney(r.amount)} ฿</td>
                      <td className="px-4 py-3 max-w-[280px]">
                        <span title={r.description || ""} className="line-clamp-2">
                          {r.description || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {r.attachment ? (
                          <a
                            href={r.attachment}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            เปิดไฟล์
                          </a>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEdit(r.id)}
                            className="inline-flex items-center rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-gray-700 hover:bg-gray-50"
                            title="แก้ไข"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => askDelete(r.id)}
                            className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-700 hover:bg-rose-100"
                            title="ลบ"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Refresh */}
          <div className="mt-3">
            <button
              onClick={fetchList}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <RefreshCcw className="h-4 w-4" /> รีเฟรช
            </button>
          </div>
        </>
      )}

      {/* ========== SUMMARY TAB ========== */}
      {tab === "summary" && (
        <div className="space-y-4">
          <div className="flex items-end gap-3">
            <div>
              <label className="mb-1 block text-sm text-gray-600">เลือกปี</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-40 rounded-lg border border-gray-200 px-3 py-2"
              />
            </div>
            <button
              onClick={fetchSummary}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <Filter className="h-4 w-4" /> ดึงสรุป
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">เดือน (YYYY-MM)</th>
                  <th className="px-4 py-3 text-right font-medium">รายรับ</th>
                  <th className="px-4 py-3 text-right font-medium">รายจ่าย</th>
                  <th className="px-4 py-3 text-right font-medium">คงเหลือ</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td className="px-4 py-6 text-center text-gray-500" colSpan={4}>
                      กำลังโหลด...
                    </td>
                  </tr>
                ) : summary.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-center text-gray-500" colSpan={4}>
                      ไม่พบข้อมูลสรุป
                    </td>
                  </tr>
                ) : (
                  summary.map((m) => (
                    <tr key={m.month} className="border-t">
                      <td className="px-4 py-3">{m.month}</td>
                      <td className="px-4 py-3 text-right text-green-700 font-medium">{fmtMoney(m.income)} ฿</td>
                      <td className="px-4 py-3 text-right text-rose-700 font-medium">{fmtMoney(m.expense)} ฿</td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          Number(m.balance) >= 0 ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {fmtMoney(m.balance)} ฿
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========== FORM MODAL ========== */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-5 py-3">
              <h3 className="text-lg font-semibold">{editingId ? "แก้ไขรายการ" : "เพิ่มรายการ"}</h3>
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitForm} className="px-5 py-4 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm text-gray-600">ประเภท</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2"
                    required
                  >
                    <option>รายรับ</option>
                    <option>รายจ่าย</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-600">หมวดหมู่</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    placeholder="เช่น ค่าเช่าสถานที่, สนับสนุน"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-600">จำนวนเงิน (฿)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-gray-600">วันที่</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm text-gray-600">คำอธิบาย</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    rows={3}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2"
                    placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm text-gray-600">ไฟล์แนบ (URL)</label>
                  <input
                    value={form.attachment}
                    onChange={(e) => setForm((f) => ({ ...f, attachment: e.target.value }))}
                    placeholder="เช่น https://…"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="mt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-gray-700 hover:bg-gray-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                  disabled={loading}
                >
                  {loading && <RefreshCcw className="h-4 w-4 animate-spin" />}
                  {editingId ? "บันทึกการแก้ไข" : "เพิ่มรายการ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========== DELETE CONFIRM MODAL ========== */}
      {confirmDelete.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-5 py-3">
              <h3 className="text-lg font-semibold">ยืนยันการลบ</h3>
              <button onClick={cancelDelete} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-5 py-4 text-gray-700">
              ต้องการลบรายการนี้จริงหรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
            </div>
            <div className="flex items-center justify-end gap-2 px-5 pb-4">
              <button
                onClick={cancelDelete}
                className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-gray-700 hover:bg-gray-50"
              >
                ยกเลิก
              </button>
              <button
                onClick={doDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-white hover:bg-rose-700"
                disabled={loading}
              >
                {loading ? "กำลังลบ..." : "ลบเลย"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
