// A small coloured label for an appointment status
const statusColors = {
  Waiting: "bg-amber-100 text-amber-800",
  "Checked In": "bg-blue-100 text-blue-800",
  Completed: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-800",
};

const StatusBadge = ({ status }) => {
  const colors = statusColors[status] || "bg-slate-100 text-slate-700";

  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${colors}`}
    >
      {status}
    </span>
  );
};

export default StatusBadge;
