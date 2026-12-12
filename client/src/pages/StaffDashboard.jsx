import { useEffect, useState } from "react";
import {
  getDashboardStats,
  getDailyAppointments,
  updateAppointmentStatus,
} from "../services/staffService";
import { getSocket } from "../services/socket";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import QueueActions from "../components/QueueActions";
import Spinner from "../components/Spinner";
import Alert from "../components/Alert";
import EmptyState from "../components/EmptyState";
import { getErrorMessage, getTodayString, formatDate } from "../utils/helpers";

const SLOT_MINUTES = 30;

const parseSlotMinutes = (timeSlot) => {
  const match = String(timeSlot || "").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
};

const formatWait = (mins) => {
  if (mins <= 0) return "Now";
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
};

const getEstimatedWait = (appointment, allAppointments) => {
  if (!["Waiting", "Checked In"].includes(appointment.status)) return "-";
  const sameDoctorQueue = allAppointments
    .filter((a) => (a.doctorId?._id || a.doctorId) === (appointment.doctorId?._id || appointment.doctorId))
    .filter((a) => ["Waiting", "Checked In"].includes(a.status))
    .sort((a, b) => {
      const am = parseSlotMinutes(a.timeSlot) ?? 0;
      const bm = parseSlotMinutes(b.timeSlot) ?? 0;
      if (am !== bm) return am - bm;
      return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
    });
  const position = sameDoctorQueue.findIndex((a) => a._id === appointment._id);
  if (position <= 0) return appointment.status === "Checked In" ? "With doctor" : "Next";
  const ahead = sameDoctorQueue.slice(0, position);
  const checkedInAhead = ahead.some((a) => a.status === "Checked In");
  const base = position * SLOT_MINUTES + (checkedInAhead ? 10 : 0);
  return `~${formatWait(base)}`;
};

const StaffDashboard = () => {
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(""); // which row is being updated
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [liveConnected, setLiveConnected] = useState(false);

  // Loads the statistics AND the queue for one date.
  // Promise.all sends both requests together instead of one after the other.
  const loadData = async (date, { silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [statsData, appointmentsData] = await Promise.all([
        getDashboardStats(date),
        getDailyAppointments(date),
      ]);
      setStats(statsData.stats);
      setAppointments(appointmentsData.appointments);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Runs when the page opens AND every time the staff picks a different date
  useEffect(() => {
    setError("");
    setMessage("");
    loadData(selectedDate);
  }, [selectedDate]);

  // Real-time queue updates (Socket.IO). Refresh when any appointment changes for the selected date.
  useEffect(() => {
    const socket = getSocket();
    const onConnect = () => setLiveConnected(true);
    const onDisconnect = () => setLiveConnected(false);
    const onQueueUpdate = (payload) => {
      if (!payload?.date || payload.date === selectedDate) {
        loadData(selectedDate, { silent: true });
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("queue:update", onQueueUpdate);
    if (socket.connected) setLiveConnected(true);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("queue:update", onQueueUpdate);
    };
  }, [selectedDate]);

  const handleStatusChange = async (appointmentId, newStatus) => {
    setUpdatingId(appointmentId);
    setError("");
    setMessage("");
    try {
      await updateAppointmentStatus(appointmentId, newStatus);
      setMessage("Status updated.");
      // Reload so the statistics cards update too
      await loadData(selectedDate);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-brand-100 bg-white/90 p-5 shadow-soft">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-800">Staff dashboard</h1>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${liveConnected ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${liveConnected ? "bg-green-500" : "bg-slate-400"}`} />
              {liveConnected ? "Live queue" : "Offline"}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Daily patient queue with real-time status updates and estimated wait times.</p>
        </div>
        <div>
          <label htmlFor="queueDate" className="mb-1 block text-sm font-medium text-slate-700">
            Date
          </label>
          <input
            id="queueDate"
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
            className="input-field"
          />
        </div>
      </div>

      <div className="space-y-3">
        <Alert message={error} />
        <Alert type="success" message={message} />
      </div>

      {loading ? (
        <Spinner text="Loading the queue..." />
      ) : (
        <>
          {stats && (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Total appointments" value={stats.total} accent="text-slate-800" />
                <StatCard label="Waiting" value={stats.waiting} accent="text-amber-600" />
                <StatCard label="Checked in" value={stats.checkedIn} accent="text-blue-600" />
                <StatCard label="Completed" value={stats.completed} accent="text-green-600" />
              </div>
              {stats.cancelled > 0 && (
                <p className="text-xs text-slate-500">
                  {stats.cancelled} cancelled appointment(s) are included in the total.
                </p>
              )}
            </>
          )}

          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-800">
              Appointments on {formatDate(selectedDate)}
            </h2>
            <p className="text-xs text-slate-500">Est. wait is based on queue position (about {SLOT_MINUTES} min/slot).</p>
          </div>

          <div>
            {appointments.length === 0 ? (
              <EmptyState
                title="No appointments"
                message="There are no appointments on this date."
              />
            ) : (
              <>
                {/* DESKTOP / TABLET: a table (hidden on small screens) */}
                <div className="hidden overflow-x-auto rounded-xl border border-brand-100 bg-white shadow-soft md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-brand-50/60 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Patient name</th>
                        <th className="px-4 py-3">Doctor name</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Time</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Est. wait</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-100">
                      {appointments.map((item) => (
                        <tr key={item._id} className="align-top">
                          <td className="px-4 py-3 font-medium text-slate-800">
                            {item.patientId?.name || "Unknown patient"}
                          </td>
                          <td className="px-4 py-3">{item.doctorId?.name}</td>
                          <td className="px-4 py-3">{formatDate(item.appointmentDate)}</td>
                          <td className="px-4 py-3">{item.timeSlot}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-4 py-3 text-slate-600">{getEstimatedWait(item, appointments)}</td>
                          <td className="px-4 py-3">
                            <QueueActions
                              item={item}
                              isUpdating={updatingId === item._id}
                              onStatusChange={handleStatusChange}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE: one card per appointment (hidden from md screens up) */}
                <div className="space-y-3 md:hidden">
                  {appointments.map((item) => (
                    <div key={item._id} className="card">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-800">
                            {item.patientId?.name || "Unknown patient"}
                          </p>
                          <p className="text-sm text-slate-500">{item.doctorId?.name}</p>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="mt-2 text-sm text-slate-600">
                        {formatDate(item.appointmentDate)} at {item.timeSlot}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Estimated wait: <span className="font-medium text-slate-700">{getEstimatedWait(item, appointments)}</span></p>
                      <div className="mt-3">
                        <QueueActions
                          item={item}
                          isUpdating={updatingId === item._id}
                          onStatusChange={handleStatusChange}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default StaffDashboard;
