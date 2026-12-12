import { useEffect, useState } from "react";
import { getMyAppointments } from "../services/appointmentService";
import { getMyWaitlist, cancelWaitlistEntry } from "../services/waitlistService";
import AppointmentCard from "../components/AppointmentCard";
import Spinner from "../components/Spinner";
import Alert from "../components/Alert";
import EmptyState from "../components/EmptyState";
import { getErrorMessage, formatDate } from "../utils/helpers";

const MyAppointments = () => {
  const [upcoming, setUpcoming] = useState([]);
  const [previous, setPrevious] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    try {
      const [data, waitData] = await Promise.all([getMyAppointments(), getMyWaitlist()]);
      setUpcoming(data.upcoming);
      setPrevious(data.previous);
      setWaitlist(waitData.entries || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const cancelWait = async (id) => {
    setError(""); setMessage("");
    try {
      await cancelWaitlistEntry(id);
      setMessage("Waitlist entry cancelled.");
      setWaitlist((prev) => prev.map((e) => (e._id === id ? { ...e, status: "Cancelled" } : e)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) {
    return <Spinner text="Loading your appointments..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">My appointments</h1>
        <p className="text-sm text-slate-500">Track upcoming visits, history, and smart waitlist requests.</p>
      </div>
      <div className="space-y-3">
        <Alert message={error} />
        <Alert type="success" message={message} />
      </div>

      <section>
        <h2 className="text-lg font-semibold text-slate-800">Upcoming</h2>
        <div className="mt-3">
          {upcoming.length === 0 ? (
            <EmptyState
              title="No upcoming appointments"
              message="Book a visit with one of our doctors."
              actionLabel="Book appointment"
              actionTo="/patient/book"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((item) => (
                <AppointmentCard key={item._id} appointment={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-800">Smart waitlist</h2>
          <span className="text-xs text-slate-500">You’ll get an in-app notification (and email if configured) when a slot opens.</span>
        </div>
        <div className="mt-3">
          {waitlist.length === 0 ? (
            <div className="card text-sm text-slate-500">No waitlist requests yet. If a slot is taken, you can join the waitlist from the booking page.</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {waitlist.map((entry) => (
                <div key={entry._id} className="card">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-800">{entry.doctorId?.name || "Doctor"}</p>
                      <p className="text-sm text-brand-700">{entry.doctorId?.specialization || "Clinic"}</p>
                    </div>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${entry.status === "Active" ? "bg-amber-100 text-amber-800" : entry.status === "Notified" ? "bg-blue-100 text-blue-800" : entry.status === "Booked" ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-600"}`}>
                      {entry.status}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{formatDate(entry.appointmentDate)} • {entry.timeSlot || "Any slot"}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {entry.status === "Notified" ? "A slot opened up — book it from the booking page." : entry.status === "Active" ? "We’ll notify you when a matching slot opens." : ""}
                  </p>
                  {entry.status === "Active" && (
                    <button onClick={() => cancelWait(entry._id)} className="btn-secondary mt-4 px-3 py-2 text-xs">Cancel waitlist</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-slate-800">Previous</h2>
        <div className="mt-3">
          {previous.length === 0 ? (
            <EmptyState title="No previous appointments" message="Your past visits will appear here." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {previous.map((item) => (
                <AppointmentCard key={item._id} appointment={item} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default MyAppointments;
