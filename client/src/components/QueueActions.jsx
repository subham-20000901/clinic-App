import { Link } from "react-router-dom";
import { APPOINTMENT_STATUSES } from "../utils/helpers";

// The "Actions" part of one queue row: a status dropdown plus links.
// It is used by BOTH the desktop table and the mobile cards,
// so we write it only once.
const QueueActions = ({ item, isUpdating, onStatusChange }) => {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <select
        value={item.status}
        disabled={isUpdating}
        onChange={(event) => onStatusChange(item._id, event.target.value)}
        className="input-field w-auto py-1"
        aria-label="Change status"
      >
        {APPOINTMENT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>

      <Link
        to={`/staff/appointments/${item._id}`}
        className="text-sm font-medium text-brand-700 hover:text-brand-800 hover:underline"
      >
        Notes &amp; AI
      </Link>

      {item.patientId && (
        <Link
          to={`/staff/patients/${item.patientId._id}`}
          className="text-sm font-medium text-brand-700 hover:text-brand-800 hover:underline"
        >
          Patient
        </Link>
      )}
    </div>
  );
};

export default QueueActions;
