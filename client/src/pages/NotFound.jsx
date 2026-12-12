import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <div className="py-16 text-center">
      <h1 className="text-4xl font-bold text-slate-700">404</h1>
      <p className="mt-2 text-slate-500">This page does not exist.</p>
      <Link to="/" className="btn-primary mt-4">
        Back to home
      </Link>
    </div>
  );
};

export default NotFound;
