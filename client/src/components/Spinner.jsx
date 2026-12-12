// A spinning circle shown while data is loading
const Spinner = ({ text = "Loading..." }) => {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600"></div>
      <p className="text-sm text-slate-500">{text}</p>
    </div>
  );
};

export default Spinner;
