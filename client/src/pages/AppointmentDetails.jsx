import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getAppointmentById } from "../services/appointmentService";
import StatusBadge from "../components/StatusBadge";
import Spinner from "../components/Spinner";
import Alert from "../components/Alert";
import { getErrorMessage, formatDate } from "../utils/helpers";

const AppointmentDetails = () => {
  const { id } = useParams(); // the :id from the URL
  const location = useLocation();
  // The booking page sends { justBooked: true } when it redirects here
  const justBooked = location.state?.justBooked;

  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAppointment = async () => {
      try {
        const data = await getAppointmentById(id);
        setAppointment(data.appointment);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    loadAppointment();
  }, [id]);

  const getTimeStatus = (appt) => {
    if (!appt) return null;
    if (["Cancelled", "Completed"].includes(appt.status)) return null;
    const d = new Date(appt.appointmentDate);
    const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(appt.timeSlot || "");
    if (!match) return null;
    let hours = Number(match[1]) % 12;
    const minutes = Number(match[2]);
    if (match[3].toUpperCase() === "PM") hours += 12;
    const apptTime = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hours, minutes));
    // Compare using local "now" vs the intended slot time (stored as UTC date+slot label convention in this app)
    const now = new Date();
    const nowAsUTCComparable = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes()));
    const diffMin = Math.round((apptTime - nowAsUTCComparable) / 60000);
    if (diffMin <= 0 && diffMin > -120) return { label: "It's your appointment time (or just passed). Please check in at reception.", tone: "green" };
    if (diffMin > 0 && diffMin <= 30) return { label: `Your appointment starts in about ${diffMin} minute(s).`, tone: "amber" };
    return null;
  };

  if (loading) {
    return <Spinner />;
  }

  return (
    <div className="mx-auto max-w-lg">
      <Link to="/patient/appointments" className="text-sm text-brand-700 hover:underline">
        &larr; Back to my appointments
      </Link>

      <div className="mt-4 space-y-4">
        {justBooked && (
          <Alert type="success" message="Your appointment has been booked successfully!" />
        )}
        <Alert message={error} />
      </div>

      {appointment && (
        <div className="space-y-4 mt-4">
          <div className="card">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-xl font-bold text-slate-800">Appointment details</h1>
              <StatusBadge status={appointment.status} />
            </div>

            {(() => {
              const t = getTimeStatus(appointment);
              if (!t) return null;
              return (
                <div className={`mt-4 rounded-lg border px-3 py-2 text-sm ${t.tone === "green" ? "border-green-200 bg-green-50 text-green-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                  {t.label}
                </div>
              );
            })()}

            <dl className="mt-5 space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">Doctor</dt>
                <dd className="font-medium text-slate-800">
                  {appointment.doctorId?.name} ({appointment.doctorId?.specialization})
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Date</dt>
                <dd className="font-medium text-slate-800">
                  {formatDate(appointment.appointmentDate)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Time</dt>
                <dd className="font-medium text-slate-800">{appointment.timeSlot}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Patient</dt>
                <dd className="font-medium text-slate-800">
                  {appointment.patientId?.name}
                </dd>
              </div>
            </dl>

            {appointment.status === "Waiting" && (
              <p className="mt-4 text-xs text-slate-500">
                Status is updated by clinic staff at reception (Waiting → Checked In → Completed). It does not change automatically by time.
              </p>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-800">Visit report / summary</h2>
              <span className="text-xs text-slate-400">Visible after staff updates notes</span>
            </div>

            {appointment.aiSummary ? (
              <div className="mt-3 rounded-lg border border-brand-100 bg-brand-50/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">AI summary (staff-reviewed source)</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{appointment.aiSummary}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">No AI summary available yet.</p>
            )}

            {appointment.medicalNotes ? (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Doctor/staff notes</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{appointment.medicalNotes}</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No medical notes have been added for this appointment yet.</p>
            )}

            <p className="mt-4 text-[11px] text-slate-400">
              This summary is for convenience only and is not a diagnosis or medical advice.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentDetails;

