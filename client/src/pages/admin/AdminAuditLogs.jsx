import { useEffect, useState } from "react";
import { getAuditLogs } from "../../services/adminService";
import Spinner from "../../components/Spinner";
import Alert from "../../components/Alert";
import { getErrorMessage, formatDateTime } from "../../utils/helpers";

const AdminAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try { const data = await getAuditLogs({ limit: 150 }); setLogs(data.logs || []); }
      catch (e) { setError(getErrorMessage(e)); }
      finally { setLoading(false); }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Activity Audit Logs</h1>
        <p className="text-sm text-slate-500">Track admin/staff actions with timestamps and details.</p>
      </div>
      <Alert message={error} />
      <div className="card">
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">Actor</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Entity</th>
                  <th className="px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-500">{formatDateTime(log.createdAt)}</td>
                    <td className="px-3 py-3">
                      <p className="font-medium text-slate-800">{log.actorName || "System"}</p>
                      <p className="text-xs capitalize text-slate-500">{log.actorRole || ""}</p>
                    </td>
                    <td className="px-3 py-3"><span className="rounded-full bg-brand-50 px-2 py-1 text-xs text-brand-800 border border-brand-100">{log.action}</span></td>
                    <td className="px-3 py-3 text-slate-600">{log.entityType}{log.entityId ? <span className="block text-[11px] text-slate-400">{String(log.entityId).slice(-8)}</span> : null}</td>
                    <td className="px-3 py-3 text-slate-600">{log.details}</td>
                  </tr>
                ))}
                {logs.length === 0 && <tr><td colSpan="5" className="px-3 py-8 text-center text-slate-500">No audit logs yet. Actions like status updates and admin changes will appear here.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminAuditLogs;
