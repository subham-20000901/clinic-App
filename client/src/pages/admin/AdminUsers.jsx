import { useEffect, useState } from "react";
import { getAdminUsers, createStaffUser, updateUserRole } from "../../services/adminService";
import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import { getErrorMessage, formatDate } from "../../utils/helpers";

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "staff" });
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("");

  const load = async () => {
    try {
      const data = await getAdminUsers(filter || undefined);
      setUsers(data.users || []);
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };

  useEffect(() => { setLoading(true); load(); }, [filter]); // eslint-disable-line

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setMessage(""); setSaving(true);
    try {
      const data = await createStaffUser(form);
      setMessage(data.message);
      setForm({ name: "", email: "", password: "", role: "staff" });
      await load();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const changeRole = async (id, role) => {
    setError(""); setMessage("");
    try {
      await updateUserRole(id, role);
      setMessage("Role updated.");
      await load();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Users & Staff</h1>
        <p className="text-sm text-slate-500">Create staff/admin accounts and manage user roles.</p>
      </div>
      <Alert message={error} />
      <Alert type="success" message={message} />

      <form onSubmit={submit} className="card grid gap-4 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-lg font-semibold text-slate-800">Create staff/admin account</h2>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
          <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input className="input-field" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
          <input className="input-field" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 6 characters" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Role</label>
          <select className="input-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <button className="btn-primary" disabled={saving}>{saving ? "Creating..." : "Create account"}</button>
        </div>
      </form>

      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-800">All users</h2>
          <select className="input-field max-w-[180px]" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All roles</option>
            <option value="patient">Patients</option>
            <option value="staff">Staff</option>
            <option value="admin">Admins</option>
          </select>
        </div>
        {loading ? <Spinner /> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Created</th>
                  <th className="px-3 py-2">Change role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-3 py-3 font-medium text-slate-800">{u.name}</td>
                    <td className="px-3 py-3 text-slate-600">{u.email}</td>
                    <td className="px-3 py-3"><span className="rounded-full bg-brand-50 px-2 py-1 text-xs capitalize text-brand-800 border border-brand-100">{u.role}</span></td>
                    <td className="px-3 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                    <td className="px-3 py-3">
                      <select className="input-field max-w-[140px] py-1.5" value={u.role} onChange={(e) => changeRole(u._id, e.target.value)}>
                        <option value="patient">patient</option>
                        <option value="staff">staff</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && <tr><td colSpan="5" className="px-3 py-6 text-center text-slate-500">No users found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
