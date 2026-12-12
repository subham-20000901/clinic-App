import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPatientDetails } from "../services/staffService";
import StatusBadge from "../components/StatusBadge";
import Spinner from "../components/Spinner";
import Alert from "../components/Alert";
import EmptyState from "../components/EmptyState";
import { getErrorMessage, formatDate } from "../utils/helpers";

const PatientDetails = () => {
  const { id } = useParams();
  const [patient, setPatient] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPatient = async () => {
      try {
        const data = await getPatientDetails(id);
        setPatient(data.patient);
        setAppointments(data.appointments);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    loadPatient();
  }, [id]);

  if (loading) {
    return <Spinner />;
  }

  return (
    <div>
      <Link to="/staff" className="text-sm text-brand-700 hover:underline">
        &larr; Back to dashboard
      </Link>

      <div className="mt-4">
        <Alert message={error} />
      </div>

      {patient && (
        <>
          <div className="card mt-4 max-w-lg">
            <h1 className="text-xl font-bold text-slate-800">{patient.name}</h1>
            <p className="text-sm text-slate-600">{patient.email}</p>
            <p className="mt-1 text-xs text-slate-500">
              Registered on {formatDate(patient.createdAt)}
            </p>
          </div>

          <h2 className="mt-8 text-lg font-semibold text-slate-800">Appointment history</h2>
          <div className="mt-3">
            {appointments.length === 0 ? (
              <EmptyState
                title="No appointments"
                message="This patient has not booked any appointments."
              />
            ) : (
              <div className="space-y-3">
                {appointments.map((item) => (
                  <div key={item._id} className="card">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-800">
                          {item.doctorId?.name}{" "}
                          <span className="font-normal text-slate-500">
                            ({item.doctorId?.specialization})
                          </span>
                        </p>
                        <p className="text-sm text-slate-600">
                          {formatDate(item.appointmentDate)} at {item.timeSlot}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
                      <p className="text-xs font-medium uppercase text-slate-500">
                        Medical notes
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-slate-700">
                        {item.medicalNotes || "No notes added yet."}
                      </p>
                      {item.aiSummary && (
                        <>
                          <p className="mt-3 text-xs font-medium uppercase text-brand-700">
                            AI summary
                          </p>
                          <p className="mt-1 text-slate-700">{item.aiSummary}</p>
                        </>
                      )}
                    </div>
                    <Link
                      to={`/staff/appointments/${item._id}`}
                      className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline"
                    >
                      Open notes &amp; AI summary
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default PatientDetails;

