import { useEffect, useState } from "react";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../services/notificationService";
import { getErrorMessage, formatDateTime } from "../utils/helpers";
import Alert from "../components/Alert";
import Spinner from "../components/Spinner";

const Notifications = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const data = await getNotifications();
      setItems(data.notifications || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markOne = async (id) => {
    try {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Notifications</h1>
          <p className="text-sm text-slate-500">Appointment reminders and clinic updates.</p>
        </div>
        <button onClick={markAll} className="btn-secondary">Mark all read</button>
      </div>
      <div className="mt-4"><Alert message={error} /></div>
      {loading ? (
        <Spinner />
      ) : (
        <div className="mt-4 space-y-3">
          {items.length === 0 ? (
            <div className="card text-sm text-slate-500">No notifications yet.</div>
          ) : (
            items.map((n) => (
              <div key={n._id} className={`card ${n.read ? "" : "border-brand-200 bg-brand-50/40"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-800">{n.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                    <p className="mt-2 text-xs text-slate-400">
                      {formatDateTime(n.createdAt)}{n.emailSent ? " • email sent" : ""}
                    </p>
                  </div>
                  {!n.read && (
                    <button onClick={() => markOne(n._id)} className="text-sm font-medium text-brand-700 hover:underline">
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Notifications;
