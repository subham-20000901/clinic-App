import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAppointmentById } from "../services/appointmentService";
import { saveMedicalNotes } from "../services/staffService";
import { generateSummary } from "../services/aiService";
import StatusBadge from "../components/StatusBadge";
import Spinner from "../components/Spinner";
import Alert from "../components/Alert";
import { getErrorMessage, formatDate } from "../utils/helpers";

const MAX_LENGTH = 5000;

const MedicalNotes = () => {
  const { id } = useParams();

  const [appointment, setAppointment] = useState(null);
  const [notes, setNotes] = useState(""); // what is typed in the box
  const [summary, setSummary] = useState(""); // the AI summary shown below

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load the appointment (with its saved notes and summary) when the page opens
  useEffect(() => {
    const loadAppointment = async () => {
      try {
        const data = await getAppointmentById(id);
        setAppointment(data.appointment);
        setNotes(data.appointment.medicalNotes || "");
        setSummary(data.appointment.aiSummary || "");
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    loadAppointment();
  }, [id]);

  // Save the notes only
  const handleSave = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const data = await saveMedicalNotes(id, notes);
      // If the notes changed, the backend clears the old summary
      setSummary(data.appointment.aiSummary || "");
      setMessage("Notes saved.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Save the notes AND ask the AI for a summary (also used for "Regenerate")
  const handleGenerate = async () => {
    if (!notes.trim()) {
      setError("Please write some medical notes first.");
      return;
    }

    setGenerating(true);
    setError("");
    setMessage("");
    try {
      const data = await generateSummary(id, notes);
      setSummary(data.appointment.aiSummary);
      setMessage("AI summary generated.");
    } catch (err) {
      // The backend says if the notes were saved even though the AI failed
      setError(getErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return <Spinner />;
  }

  const isBusy = saving || generating;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/staff" className="text-sm text-brand-700 hover:underline">
        &larr; Back to dashboard
      </Link>

      <div className="mt-4 space-y-3">
        <Alert message={error} />
        <Alert type="success" message={message} />
      </div>

      {appointment && (
        <>
          <div className="card mt-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-slate-800">
                  Medical notes and AI summary
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Patient:{" "}
                  {appointment.patientId ? (
                    <Link
                      to={`/staff/patients/${appointment.patientId._id}`}
                      className="font-medium text-brand-700 hover:underline"
                    >
                      {appointment.patientId.name}
                    </Link>
                  ) : (
                    "Unknown"
                  )}
                </p>
                <p className="text-sm text-slate-600">
                  {appointment.doctorId?.name} - {formatDate(appointment.appointmentDate)} at{" "}
                  {appointment.timeSlot}
                </p>
              </div>
              <StatusBadge status={appointment.status} />
            </div>
          </div>

          <div className="card mt-4">
            <label htmlFor="notes" className="mb-1 block text-sm font-medium text-slate-700">
              Medical notes
            </label>
            <textarea
              id="notes"
              rows={8}
              maxLength={MAX_LENGTH}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Example: Patient has been experiencing headaches for three days. Reports difficulty sleeping and has a previous history of migraines."
              className="input-field"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-500">
              <span>Use dummy data only. Do not enter real patient information.</span>
              <span>
                {notes.length}/{MAX_LENGTH}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleSave}
                disabled={isBusy}
                className="btn-secondary"
              >
                {saving ? "Saving..." : "Save notes"}
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isBusy}
                className="btn-primary"
              >
                {generating
                  ? "Generating summary..."
                  : summary
                  ? "Regenerate AI summary"
                  : "Generate AI summary"}
              </button>
            </div>
          </div>

          <div className="card mt-4 border-brand-200 bg-brand-50">
            <h2 className="font-semibold text-brand-900">AI summary</h2>
            {generating ? (
              <Spinner text="Asking the AI..." />
            ) : summary ? (
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">{summary}</p>
            ) : (
              <p className="mt-2 text-sm text-slate-600">
                No summary yet. Write notes and press "Generate AI summary".
              </p>
            )}
            <p className="mt-3 text-xs text-slate-500">
              AI-generated summary of the notes above. It is not a diagnosis and is not
              medical advice. Always check it against the original notes.
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default MedicalNotes;

