import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getMyAppointments } from "../services/appointmentService";
import AppointmentCard from "../components/AppointmentCard";
import Spinner from "../components/Spinner";
import Alert from "../components/Alert";
import { getErrorMessage } from "../utils/helpers";

const PatientDashboard = () => {
  const { user } = useAuth();
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Runs once when the page opens: load the patient's appointments
  useEffect(() => {
    const loadAppointments = async () => {
      try {
        const data = await getMyAppointments();
        setUpcoming(data.upcoming);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    loadAppointments();
  }, []);

  return (
    <div>
      <div className="rounded-2xl border border-brand-100 bg-white/80 p-6 shadow-soft">
        <p className="text-sm font-medium text-brand-700">Patient dashboard</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-800">Hello, {user.name}</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your visits and book appointments with ease.</p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="card bg-gradient-to-br from-white to-brand-50/60">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
              <path d="M12 5v14m-7-7h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="font-semibold text-slate-800">Book an appointment</h2>
          <p className="mt-1 text-sm text-slate-500">
            Choose a doctor, a date and a free time slot.
          </p>
          <Link to="/patient/book" className="btn-primary mt-4">
            Book now
          </Link>
        </div>
        <div className="card">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
              <path d="M8 7V3m8 4V3M4 9h16M7 13h4m-4 4h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="font-semibold text-slate-800">My appointments</h2>
          <p className="mt-1 text-sm text-slate-500">
            See your upcoming and previous visits.
          </p>
          <Link to="/patient/appointments" className="btn-secondary mt-4">
            View all
          </Link>
        </div>
      </div>

      <h2 className="mt-8 text-lg font-semibold text-slate-800">Your next appointment</h2>
      <div className="mt-3">
        <Alert message={error} />
        {loading && <Spinner />}
        {!loading && !error && upcoming.length === 0 && (
          <div className="card text-sm text-slate-500">You have no upcoming appointments.</div>
        )}
        {!loading && upcoming.length > 0 && (
          <div className="max-w-md">
            <AppointmentCard appointment={upcoming[0]} />
            <p className="mt-2 text-xs text-slate-500">
              You have {upcoming.length} upcoming appointment(s) in total.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDashboard;
