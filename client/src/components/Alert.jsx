// Shows a success or error message. Shows nothing if there is no message.
const Alert = ({ type = "error", message }) => {
  if (!message) return null;

  const colors =
    type === "success"
      ? "border-brand-200 bg-brand-50 text-brand-900"
      : "border-red-200 bg-red-50 text-red-800";

  return (
    <div role="alert" className={`rounded-lg border px-4 py-3 text-sm ${colors}`}>
      {message}
    </div>
  );
};

export default Alert;
