import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDoctors, getDoctorSlots } from "../services/doctorService";
import { bookAppointment } from "../services/appointmentService";
import { joinWaitlist } from "../services/waitlistService";
import Spinner from "../components/Spinner";
import Alert from "../components/Alert";
import EmptyState from "../components/EmptyState";
import { getErrorMessage, getTodayString, formatDate } from "../utils/helpers";

const BookAppointment = () => {
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [slotInfo, setSlotInfo] = useState(null); // answer from the slots API
  const [selectedSlot, setSelectedSlot] = useState("");

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [booking, setBooking] = useState(false);
  const [joiningWaitlist, setJoiningWaitlist] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load the list of doctors once, when the page opens
  useEffect(() => {
    const loadDoctors = async () => {
      try {
        const data = await getDoctors();
        setDoctors(data.doctors);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoadingDoctors(false);
      }
    };

    loadDoctors();
  }, []);

  // Asks the backend for the slots of one doctor on one date.
  // We call this from the click/change handlers below (not from useEffect),
  // which keeps the logic easy to follow.
  const loadSlots = async (doctorId, date) => {
    setSelectedSlot("");

    // We need BOTH a doctor and a date
    if (!doctorId || !date) {
      setSlotInfo(null);
      return;
    }

    setLoadingSlots(true);
    try {
      const data = await getDoctorSlots(doctorId, date);
      setSlotInfo(data);
    } catch (err) {
      setError(getErrorMessage(err));
      setSlotInfo(null);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleDoctorSelect = (doctorId) => {
    setError("");
    setSuccess("");
    setSelectedDoctorId(doctorId);
    loadSlots(doctorId, selectedDate);
  };

  const handleDateChange = (event) => {
    const date = event.target.value;
    setError("");
    setSuccess("");
    setSelectedDate(date);
    loadSlots(selectedDoctorId, date);
  };

  const handleConfirm = async () => {
    if (!selectedDoctorId || !selectedDate || !selectedSlot) {
      setError("Please choose a doctor, a date and a time slot.");
      return;
    }

    setBooking(true);
    setError("");
    setSuccess("");
    try {
      const data = await bookAppointment({
        doctorId: selectedDoctorId,
        appointmentDate: selectedDate,
        timeSlot: selectedSlot,
      });
      // Success: open the appointment details page
      navigate(`/patient/appointments/${data.appointment._id}`, {
        state: { justBooked: true },
      });
    } catch (err) {
      // Most common reason: someone else booked this slot a moment ago (409).
      // Show the message and reload the slots so the taken slot is disabled.
      setError(getErrorMessage(err));
      loadSlots(selectedDoctorId, selectedDate);
    } finally {
      setBooking(false);
    }
  };

  const handleJoinWaitlist = async () => {
    if (!selectedDoctorId || !selectedDate) {
      setError("Choose a doctor and date first to join the waitlist.");
      return;
    }
    setJoiningWaitlist(true);
    setError("");
    setSuccess("");
    try {
      const data = await joinWaitlist({
        doctorId: selectedDoctorId,
        appointmentDate: selectedDate,
        timeSlot: selectedSlot || "",
      });
      setSuccess(data.message || "Added to waitlist.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setJoiningWaitlist(false);
    }
  };

  const selectedDoctor = doctors.find((doctor) => doctor._id === selectedDoctorId);

  if (loadingDoctors) {
    return <Spinner text="Loading doctors..." />;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-brand-100 bg-white/80 p-6 shadow-soft">
        <p className="text-sm font-medium text-brand-700">Appointment booking</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-800">Book an appointment</h1>
        <p className="mt-1 text-sm text-slate-500">Choose a doctor, pick a date, and confirm a free time slot.</p>
      </div>

      <div className="space-y-3">
        <Alert message={error} />
        <Alert type="success" message={success} />
      </div>

      {/* STEP 1: choose a doctor */}
      <section className="card">
        <div className="mb-4 flex items-center gap-3">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">1</span>
          <h2 className="text-lg font-semibold text-slate-800">Choose a doctor</h2>
        </div>
        {doctors.length === 0 ? (
          <EmptyState title="No doctors available" message="Please check again later." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doctor) => {
              const isSelected = doctor._id === selectedDoctorId;
              return (
                <button
                  key={doctor._id}
                  type="button"
                  onClick={() => handleDoctorSelect(doctor._id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? "border-brand-400 bg-brand-50 ring-2 ring-brand-200"
                      : "border-brand-100 bg-white hover:border-brand-300 hover:bg-brand-50/40"
                  }`}
                >
                  <p className="font-semibold text-slate-800">{doctor.name}</p>
                  <p className="mt-0.5 text-sm font-medium text-brand-700">{doctor.specialization}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    Available: {doctor.availableDays.map((day) => day.slice(0, 3)).join(", ")}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* STEP 2: choose a date */}
      <section className="card">
        <div className="mb-4 flex items-center gap-3">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">2</span>
          <h2 className="text-lg font-semibold text-slate-800">Choose a date</h2>
        </div>
        <input
          type="date"
          value={selectedDate}
          min={getTodayString()}
          onChange={handleDateChange}
          className="input-field max-w-xs"
        />
        <p className="mt-2 text-xs text-slate-500">Only today and future dates can be selected.</p>
      </section>

      {/* STEP 3: choose a time slot */}
      <section className="card">
        <div className="mb-4 flex items-center gap-3">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">3</span>
          <h2 className="text-lg font-semibold text-slate-800">Choose a time</h2>
        </div>
        <div>
          {!selectedDoctorId || !selectedDate ? (
            <p className="text-sm text-slate-500">Select a doctor and a date to see the available times.</p>
          ) : loadingSlots ? (
            <Spinner text="Loading time slots..." />
          ) : slotInfo && !slotInfo.isWorkingDay ? (
            <EmptyState
              title="Doctor not available"
              message={`${selectedDoctor?.name} does not work on ${slotInfo.dayName}s. Please choose another date.`}
            />
          ) : slotInfo ? (
            <>
              <div className="flex flex-wrap gap-2">
                {slotInfo.slots.map((slot) => {
                  const isSelected = slot.time === selectedSlot;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.isAvailable}
                      onClick={() => { setSelectedSlot(slot.time); setSuccess(""); }}
                      className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                        isSelected
                          ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                          : slot.isAvailable
                          ? "border-brand-200 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50"
                          : "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                      }`}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>

              {/* Smart Waitlist */}
              <div className="mt-5 rounded-xl border border-brand-100 bg-brand-50/40 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-800">No suitable slot available?</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Join the smart waitlist and we&apos;ll notify you automatically if a slot opens (for example, when someone cancels).
                    </p>
                    {selectedSlot && !slotInfo.slots.find((s) => s.time === selectedSlot)?.isAvailable && (
                      <p className="mt-1 text-xs text-amber-700">The selected slot is currently taken — you can waitlist this exact slot.</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleJoinWaitlist}
                    disabled={joiningWaitlist}
                    className="btn-secondary whitespace-nowrap"
                  >
                    {joiningWaitlist ? "Joining..." : selectedSlot ? "Join waitlist for this slot" : "Join waitlist (any slot)"}
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </section>

      {/* Summary and confirm button */}
      {selectedDoctor && selectedDate && selectedSlot && (
        <div className="card max-w-md border-brand-200 bg-brand-50/60">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Booking summary</p>
          <h3 className="mt-1 font-semibold text-slate-800">{selectedDoctor.name}</h3>
          <p className="text-sm text-brand-700">{selectedDoctor.specialization}</p>
          <p className="mt-2 text-sm text-slate-600">
            {formatDate(selectedDate)} at {selectedSlot}
          </p>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={booking}
            className="btn-primary mt-4 w-full"
          >
            {booking ? "Booking..." : "Confirm appointment"}
          </button>
        </div>
      )}
    </div>
  );
};

export default BookAppointment;
