import { useEffect, useState } from "react";
import { getAdminAppointments, getAdminDoctors } from "../../services/adminService";
import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import StatusBadge from "../../components/StatusBadge";
import { getErrorMessage, formatDate, getTodayString } from "../../utils/helpers";

const AdminAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ date: "", status: "", doctorId: "" });

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.date) params.date = filters.date;
      if (filters.status) params.status = filters.status;
      if (filters.doctorId) params.doctorId = filters.doctorId;
      const [aData, dData] = await Promise.all([getAdminAppointments(params), getAdminDoctors()]);
      setAppointments(aData.appointments || []);
      setDoctors(dData.doctors || []);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // initial

  const onFilter = async (e) => {
    e.preventDefault();
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Appointments</h1>
        <p className="text-sm text-slate-500">Monitor and filter all clinic appointments.</p>
      </div>
      <Alert message={error} />

      <form onSubmit={onFilter} className="card grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Date</label>
          <input type="date" className="input-field" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
          <select className="input-field" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All statuses</option>
            <option>Waiting</option>
            <option>Checked In</option>
            <option>Completed</option>
            <option>Cancelled</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Doctor</label>
          <select className="input-field" value={filters.doctorId} onChange={(e) => setFilters({ ...filters, doctorId: e.target.value })}>
            <option value="">All doctors</option>
            {doctors.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary w-full">Apply</button>
        </div>
        <div className="flex items-end">
          <button type="button" className="btn-secondary w-full" onClick={() => { setFilters({ date: getTodayString(), status: "", doctorId: "" }); setTimeout(load, 0); }}>Today</button>
        </div>
      </form>

      <div className="card">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">Results</h2>
          <span className="text-sm text-slate-500">{appointments.length} appointment(s)</span>
        </div>
        {loading ? <Spinner /> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Patient</th>
                  <th className="px-3 py-2">Doctor</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {appointments.map((a) => (
                  <tr key={a._id}>
                    <td className="px-3 py-3">
                      <p className="font-medium text-slate-800">{a.patientId?.name || "Unknown"}</p>
                      <p className="text-xs text-slate-500">{a.patientId?.email || ""}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-700">{a.doctorId?.name || "Doctor"}<div className="text-xs text-slate-500">{a.doctorId?.specialization || ""}</div></td>
                    <td className="px-3 py-3 text-slate-600">{formatDate(a.appointmentDate)}</td>
                    <td className="px-3 py-3 text-slate-600">{a.timeSlot}</td>
                    <td className="px-3 py-3"><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
                {appointments.length === 0 && (
                  <tr><td colSpan="5" className="px-3 py-8 text-center text-slate-500">No appointments found for the selected filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminAppointments;
