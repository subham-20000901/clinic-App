import { useEffect, useState } from "react";
import { getWaitlistAdmin } from "../../services/waitlistService";
import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import { getErrorMessage, formatDate, formatDateTime } from "../../utils/helpers";

const statusColor = {
  Active: "bg-amber-100 text-amber-800",
  Notified: "bg-blue-100 text-blue-800",
  Booked: "bg-green-100 text-green-800",
  Cancelled: "bg-slate-100 text-slate-600",
};

const AdminWaitlist = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getWaitlistAdmin(status ? { status } : {});
      setEntries(data.entries || []);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, [status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Smart Waitlist</h1>
          <p className="text-sm text-slate-500">
            Patients waiting for cancelled/opened slots. They are notified automatically when a slot opens.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
          <select className="input-field" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="Active">Active</option>
            <option value="Notified">Notified</option>
            <option value="Booked">Booked</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>
      <Alert message={error} />
      <div className="card">
        {loading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Patient</th>
                  <th className="px-3 py-2">Doctor</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Preferred slot</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {entries.map((e) => (
                  <tr key={e._id}>
                    <td className="px-3 py-3">
                      <p className="font-medium text-slate-800">{e.patientId?.name || "Patient"}</p>
                      <p className="text-xs text-slate-500">{e.patientId?.email || ""}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-700">{e.doctorId?.name || "Doctor"}</td>
                    <td className="px-3 py-3 text-slate-600">{formatDate(e.appointmentDate)}</td>
                    <td className="px-3 py-3 text-slate-600">{e.timeSlot || "Any slot"}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusColor[e.status] || "bg-slate-100 text-slate-600"}`}>
                        {e.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-500">{formatDateTime(e.createdAt)}</td>
                  </tr>
                ))}
                {entries.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-3 py-8 text-center text-slate-500">No waitlist entries found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminWaitlist;
