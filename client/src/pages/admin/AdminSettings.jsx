import { useEffect, useState } from "react";
import { getSettings, updateSettings } from "../../services/adminService";
import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import { getErrorMessage } from "../../utils/helpers";

const AdminSettings = () => {
  const [form, setForm] = useState({
    clinicName: "",
    clinicEmail: "",
    clinicPhone: "",
    address: "",
    workingHours: "",
    slotDurationMinutes: 30,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const data = await getSettings();
        setForm((p) => ({ ...p, ...(data.settings || {}) }));
      } catch (e) {
        setError(getErrorMessage(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const data = await updateSettings(form);
      setMessage(data.message || "Settings saved.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Clinic Settings</h1>
        <p className="text-sm text-slate-500">Manage clinic profile and availability settings.</p>
      </div>
      <Alert message={error} />
      <Alert type="success" message={message} />
      <form onSubmit={save} className="card grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-slate-700">Clinic name</label>
          <input className="input-field" value={form.clinicName || ""} onChange={(e) => setForm({ ...form, clinicName: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Clinic email</label>
          <input className="input-field" value={form.clinicEmail || ""} onChange={(e) => setForm({ ...form, clinicEmail: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Phone</label>
          <input className="input-field" value={form.clinicPhone || ""} onChange={(e) => setForm({ ...form, clinicPhone: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-slate-700">Address</label>
          <input className="input-field" value={form.address || ""} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Working hours</label>
          <input className="input-field" value={form.workingHours || ""} onChange={(e) => setForm({ ...form, workingHours: e.target.value })} placeholder="Mon-Fri 9:00 AM - 5:00 PM" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Slot duration (minutes)</label>
          <input className="input-field" type="number" min="5" max="120" value={form.slotDurationMinutes || 30} onChange={(e) => setForm({ ...form, slotDurationMinutes: Number(e.target.value) })} />
        </div>
        <div className="sm:col-span-2">
          <button className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Save settings"}</button>
        </div>
      </form>

      <div className="card bg-brand-50/40">
        <h2 className="font-semibold text-slate-800">Email reminders (configuration)</h2>
        <p className="mt-1 text-sm text-slate-600">
          Automated reminders run from the backend scheduler. Configure SMTP in <code>server/.env</code> (SMTP_HOST, SMTP_PORT, SMTP_USER,
          SMTP_PASS, SMTP_FROM). If SMTP is not configured, reminders are still recorded as in-app notifications and email delivery is safely
          skipped.
        </p>
      </div>
    </div>
  );
};

export default AdminSettings;
