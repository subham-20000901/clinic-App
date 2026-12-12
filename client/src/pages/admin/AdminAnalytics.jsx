import { useEffect, useState } from "react";
import { getDoctorAnalytics, getAdminDoctors } from "../../services/adminService";
import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import StatCard from "../../components/StatCard";
import { getErrorMessage } from "../../utils/helpers";

const BarChart = ({ data, valueKey, label = "Appointments", color = "bg-brand-500" }) => {
  const max = Math.max(1, ...data.map((d) => d[valueKey] || 0));
  return (
    <div className="mt-4">
      <div className="flex h-44 items-end gap-2">
        {data.map((d) => (
          <div key={d.date || d.name} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-36 w-full items-end rounded-md bg-brand-50 p-1">
              <div className={`w-full rounded-md ${color}`} style={{ height: `${Math.max(4, ((d[valueKey] || 0) / max) * 100)}%` }} title={`${d.date || d.name}: ${d[valueKey] || 0}`} />
            </div>
            <span className="max-w-full truncate text-[10px] text-slate-400">{(d.date || d.name || "").slice(0, 8)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">{label}</p>
    </div>
  );
};

const AdminAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [doctorId, setDoctorId] = useState("");

  const load = async (id = doctorId) => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (id) params.doctorId = id;
      const [aData, dData] = await Promise.all([getDoctorAnalytics(params), getAdminDoctors()]);
      setAnalytics(aData);
      setDoctors(dData.doctors || []);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(""); }, []);

  const totals = analytics?.totals || { total: 0, completed: 0, cancelled: 0, waiting: 0, checkedIn: 0 };
  const completionRate = totals.total ? Math.round((totals.completed / totals.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Doctor Analytics</h1>
          <p className="text-sm text-slate-500">Performance, appointment trends, and clinic statistics.</p>
        </div>
        <div className="w-full max-w-xs">
          <label className="mb-1 block text-sm font-medium text-slate-700">Filter by doctor</label>
          <select className="input-field" value={doctorId} onChange={(e) => { setDoctorId(e.target.value); load(e.target.value); }}>
            <option value="">All doctors</option>
            {doctors.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
      </div>

      <Alert message={error} />
      {loading ? <Spinner text="Loading analytics..." /> : analytics && (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
            <StatCard label="Total" value={totals.total} accent="text-slate-800" />
            <StatCard label="Completed" value={totals.completed} accent="text-green-600" />
            <StatCard label="Cancelled" value={totals.cancelled} accent="text-red-600" />
            <StatCard label="Waiting" value={totals.waiting} accent="text-amber-600" />
            <StatCard label="Completion rate" value={`${completionRate}%`} accent="text-brand-700" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card">
              <h2 className="text-lg font-semibold text-slate-800">Appointment trend</h2>
              <p className="text-sm text-slate-500">Daily appointment volume (selected range).</p>
              {analytics.trend?.length ? <BarChart data={analytics.trend} valueKey="total" label="Total appointments per day" /> : <p className="mt-4 text-sm text-slate-500">No trend data yet.</p>}
            </div>
            <div className="card">
              <h2 className="text-lg font-semibold text-slate-800">Completed trend</h2>
              <p className="text-sm text-slate-500">Completed appointments per day.</p>
              {analytics.trend?.length ? <BarChart data={analytics.trend} valueKey="completed" label="Completed per day" color="bg-green-500" /> : <p className="mt-4 text-sm text-slate-500">No trend data yet.</p>}
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold text-slate-800">Doctor performance</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-brand-50/60 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Doctor</th>
                    <th className="px-3 py-2">Total</th>
                    <th className="px-3 py-2">Completed</th>
                    <th className="px-3 py-2">Cancelled</th>
                    <th className="px-3 py-2">Waiting</th>
                    <th className="px-3 py-2">Completion rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-100">
                  {(analytics.perDoctor || []).map((d) => (
                    <tr key={d.doctorId}>
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-800">{d.name}</p>
                        <p className="text-xs text-slate-500">{d.specialization}</p>
                      </td>
                      <td className="px-3 py-3">{d.total}</td>
                      <td className="px-3 py-3 text-green-700">{d.completed}</td>
                      <td className="px-3 py-3 text-red-600">{d.cancelled}</td>
                      <td className="px-3 py-3 text-amber-700">{d.waiting}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 rounded-full bg-slate-100">
                            <div className="h-2 rounded-full bg-brand-500" style={{ width: `${d.completionRate}%` }} />
                          </div>
                          <span className="text-xs text-slate-600">{d.completionRate}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(analytics.perDoctor || []).length === 0 && (
                    <tr><td colSpan="6" className="px-3 py-8 text-center text-slate-500">No analytics data yet. Book and manage appointments to see trends.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminAnalytics;
