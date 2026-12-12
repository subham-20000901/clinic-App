import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge";
import { formatDate } from "../utils/helpers";

// One appointment shown as a card (used in the patient's lists).
// The doctor's details are inside appointment.doctorId because the
// backend used populate() to fill them in.
const AppointmentCard = ({ appointment }) => {
  const doctor = appointment.doctorId;

  return (
    <Link
      to={`/patient/appointments/${appointment._id}`}
      className="card block transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-slate-800">
            {doctor?.name || "Doctor"}
          </p>
          <p className="text-sm text-brand-700">{doctor?.specialization}</p>
        </div>
        <StatusBadge status={appointment.status} />
      </div>
      <p className="mt-3 text-sm text-slate-600">
        {formatDate(appointment.appointmentDate)} at {appointment.timeSlot}
      </p>
    </Link>
  );
};

export default AppointmentCard;
