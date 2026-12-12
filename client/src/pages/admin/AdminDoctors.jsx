import { useEffect, useState } from "react";
import { getAdminDoctors, createDoctor, updateDoctor, deleteDoctor } from "../../services/adminService";
import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import { getErrorMessage } from "../../utils/helpers";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const emptyForm = { name: "", specialization: "", availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], availableSlots: "09:00 AM, 09:30 AM, 10:00 AM, 10:30 AM", isActive: true };

const AdminDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    try {
      const data = await getAdminDoctors();
      setDoctors(data.doctors || []);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const parseSlots = (value) => value.split(",").map((s) => s.trim()).filter(Boolean);

  const reset = () => { setEditingId(null); setForm(emptyForm); };

  const startEdit = (doc) => {
    setEditingId(doc._id);
    setForm({ name: doc.name, specialization: doc.specialization, availableDays: doc.availableDays || [], availableSlots: (doc.availableSlots || []).join(", "), isActive: doc.isActive });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleDay = (day) => {
    setForm((p) => ({ ...p, availableDays: p.availableDays.includes(day) ? p.availableDays.filter((d) => d !== day) : [...p.availableDays, day] }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setMessage("");
    const payload = { ...form, availableSlots: parseSlots(form.availableSlots) };
    if (!payload.name || !payload.specialization) return setError("Name and specialization are required.");
    if (payload.availableDays.length === 0) return setError("Select at least one available day.");
    if (payload.availableSlots.length === 0) return setError("Add at least one time slot.");
    setSaving(true);
    try {
      if (editingId) {
        const data = await updateDoctor(editingId, payload);
        setMessage(data.message || "Doctor updated.");
      } else {
        const data = await createDoctor(payload);
        setMessage(data.message || "Doctor created.");
      }
      reset();
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete/deactivate this doctor?")) return;
    setError(""); setMessage("");
    try {
      const data = await deleteDoctor(id);
      setMessage(data.message);
      await load();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Doctors</h1>
        <p className="text-sm text-slate-500">Manage doctor profiles, availability, and schedules.</p>
      </div>
      <Alert message={error} />
      <Alert type="success" message={message} />

      <form onSubmit={submit} className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">{editingId ? "Edit doctor" : "Add doctor"}</h2>
          {editingId && <button type="button" onClick={reset} className="text-sm text-brand-700 hover:underline">Cancel edit</button>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
            <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Dr. Jane Smith" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Specialization</label>
            <input className="input-field" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="Cardiologist" />
          </div>
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Available days</label>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day) => (
              <button key={day} type="button" onClick={() => toggleDay(day)} className={`rounded-full px-3 py-1.5 text-xs font-medium border ${form.availableDays.includes(day) ? "bg-brand-600 text-white border-brand-600" : "bg-white text-slate-600 border-brand-200 hover:bg-brand-50"}`}>
                {day.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Time slots (comma separated)</label>
          <input className="input-field" value={form.availableSlots} onChange={(e) => setForm({ ...form, availableSlots: e.target.value })} placeholder="09:00 AM, 09:30 AM, 10:00 AM" />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          Active (visible for booking)
        </label>
        <div>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : editingId ? "Update doctor" : "Add doctor"}</button>
        </div>
      </form>

      <div className="card">
        <h2 className="text-lg font-semibold text-slate-800">All doctors</h2>
        {loading ? <Spinner /> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Specialization</th>
                  <th className="px-3 py-2">Days</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {doctors.map((doc) => (
                  <tr key={doc._id}>
                    <td className="px-3 py-3 font-medium text-slate-800">{doc.name}</td>
                    <td className="px-3 py-3 text-slate-600">{doc.specialization}</td>
                    <td className="px-3 py-3 text-slate-500">{(doc.availableDays || []).map((d) => d.slice(0,3)).join(", ")}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-medium ${doc.isActive ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-600"}`}>{doc.isActive ? "Active" : "Inactive"}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-3">
                        <button onClick={() => startEdit(doc)} className="text-brand-700 hover:underline">Edit</button>
                        <button onClick={() => handleDelete(doc._id)} className="text-red-600 hover:underline">Remove</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {doctors.length === 0 && <tr><td colSpan="5" className="px-3 py-6 text-center text-slate-500">No doctors found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDoctors;
