import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminOverview } from "../../services/adminService";
import StatCard from "../../components/StatCard";
import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import { getErrorMessage, formatDate } from "../../utils/helpers";

const MiniBars = ({ data }) => {
  const max = Math.max(1, ...data.map((d) => d.total));
  return (
    <div className="mt-4">
      <div className="flex h-40 items-end gap-2">
        {data.map((d) => (
          <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-32 w-full items-end rounded-md bg-brand-50 p-1">
              <div className="w-full rounded-md bg-brand-500" style={{ height: `${Math.max(6, (d.total / max) * 100)}%` }} title={`${d.date}: ${d.total}`} />
            </div>
            <span className="text-[10px] text-slate-400">{d.date.slice(5)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">Appointments over the last 7 days</p>
    </div>
  );
};

const AdminOverview = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setData(await getAdminOverview());
      } catch (e) {
        setError(getErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Spinner text="Loading admin dashboard..." />;

  const s = data?.stats || {};
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-brand-100 bg-white/90 p-6 shadow-soft">
        <p className="text-sm font-medium text-brand-700">Admin dashboard</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-800">Clinic overview</h1>
        <p className="mt-1 text-sm text-slate-500">Monitor operations, staff activity, and appointment performance.</p>
      </div>
      <Alert message={error} />
      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard label="Total patients" value={s.totalPatients} accent="text-brand-700" />
            <StatCard label="Doctors" value={s.totalDoctors} accent="text-slate-800" />
            <StatCard label="Staff members" value={s.totalStaff} accent="text-slate-800" />
            <StatCard label="Total appointments" value={s.totalAppointments} accent="text-brand-700" />
          </div>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard label="Today" value={s.todayAppointments} accent="text-slate-800" />
            <StatCard label="Waiting today" value={s.waitingToday} accent="text-amber-600" />
            <StatCard label="Completed today" value={s.completedToday} accent="text-green-600" />
            <StatCard label="Open waitlist" value={s.openWaitlist} accent="text-brand-700" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-800">Weekly trend</h2>
                <Link to="/admin/analytics" className="text-sm font-medium text-brand-700 hover:underline">View analytics</Link>
              </div>
              <MiniBars data={data.trend || []} />
            </div>

            <div className="card">
              <h2 className="text-lg font-semibold text-slate-800">Recent appointments</h2>
              <div className="mt-4 space-y-3">
                {(data.recentAppointments || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No appointments yet.</p>
                ) : (
                  data.recentAppointments.map((a) => (
                    <div key={a._id} className="flex items-center justify-between gap-3 rounded-lg border border-brand-100 bg-brand-50/30 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{a.patientId?.name || "Patient"}</p>
                        <p className="truncate text-xs text-slate-500">{a.doctorId?.name || "Doctor"} • {formatDate(a.appointmentDate)} {a.timeSlot}</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-brand-100 bg-white px-2 py-1 text-xs text-slate-600">{a.status}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminOverview;
