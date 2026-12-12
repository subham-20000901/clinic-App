// A number with a label, used on the staff dashboard
const StatCard = ({ label, value, accent }) => {
  return (
    <div className="card relative overflow-hidden">
      <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-brand-100/70" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${accent}`}>{value}</p>
    </div>
  );
};

export default StatCard;
