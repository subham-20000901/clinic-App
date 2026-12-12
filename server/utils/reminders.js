import Appointment from "../models/Appointment.js";
import ClinicSetting from "../models/ClinicSetting.js";
import { createNotification } from "./notify.js";
import { parseDateString, timeToMinutes } from "./dateUtils.js";

const REMINDER_KEY = "lastReminderRunDate";

const getLocalDateString = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const minutesNowLocal = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

export const runAppointmentReminders = async () => {
  try {
    const now = new Date();
    const todayStr = getLocalDateString(now);
    const tomorrowD = new Date(now);
    tomorrowD.setDate(tomorrowD.getDate() + 1);
    const tomorrowStr = getLocalDateString(tomorrowD);

    // Use local-calendar dates (same convention as booking form) to avoid UTC day-boundary mismatches.
    const today = parseDateString(todayStr);
    const tomorrow = parseDateString(tomorrowStr);
    if (!today || !tomorrow) return;

    // 1) Tomorrow reminders (once per day)
    const lastRun = await ClinicSetting.findOne({ key: REMINDER_KEY });
    if (lastRun?.value !== tomorrowStr) {
      const appointments = await Appointment.find({
        appointmentDate: tomorrow,
        status: { $in: ["Waiting", "Checked In"] },
      })
        .populate("patientId", "name email")
        .populate("doctorId", "name specialization");

      for (const appt of appointments) {
        if (!appt.patientId?._id) continue;
        const markerKey = `reminder:${appt._id}:${tomorrowStr}`;
        const exists = await ClinicSetting.findOne({ key: markerKey });
        if (exists) continue;

        const msg = `Reminder: You have an appointment with ${appt.doctorId?.name || "your doctor"} on ${tomorrowStr} at ${appt.timeSlot}. Please arrive a few minutes early.`;
        await createNotification({
          userId: appt.patientId._id,
          type: "reminder",
          title: "Upcoming appointment reminder",
          message: msg,
          meta: { appointmentId: String(appt._id), date: tomorrowStr },
          email: appt.patientId.email
            ? {
                to: appt.patientId.email,
                subject: "CareClinic appointment reminder",
                text: `Hi ${appt.patientId.name || "there"},\n\n${msg}\n\n- CareClinic`,
              }
            : undefined,
        });
        await ClinicSetting.create({ key: markerKey, value: true, updatedAt: new Date() });
      }

      await ClinicSetting.findOneAndUpdate(
        { key: REMINDER_KEY },
        { value: tomorrowStr, updatedAt: new Date() },
        { upsert: true }
      );
    }

    // 2) "Appointment time is coming / now" notifications for today's appointments (best-effort)
    const todayLocalStr = getLocalDateString();
    const nowMin = minutesNowLocal();
    const todaysAppointments = await Appointment.find({
      appointmentDate: today,
      status: { $in: ["Waiting", "Checked In"] },
    })
      .populate("patientId", "name email")
      .populate("doctorId", "name");

    for (const appt of todaysAppointments) {
      if (!appt.patientId?._id) continue;
      const slotMin = timeToMinutes(appt.timeSlot);
      const diff = slotMin - nowMin; // minutes until appointment
      const isDueSoon = diff <= 30 && diff >= -60; // 30 min before to 60 min after
      if (!isDueSoon) continue;

      const markerKey = `due:${appt._id}:${todayLocalStr}:${appt.timeSlot}`;
      const exists = await ClinicSetting.findOne({ key: markerKey });
      if (exists) continue;

      const whenText = diff > 0 ? `in about ${diff} minute(s)` : "now";
      const msg = `Your appointment with ${appt.doctorId?.name || "your doctor"} is ${whenText} (${appt.timeSlot}). Please be ready at the clinic.`;
      await createNotification({
        userId: appt.patientId._id,
        type: "appointment_due",
        title: "Appointment time reminder",
        message: msg,
        meta: { appointmentId: String(appt._id), date: todayLocalStr, timeSlot: appt.timeSlot },
        email: appt.patientId.email
          ? {
              to: appt.patientId.email,
              subject: "CareClinic: your appointment time is coming up",
              text: `Hi ${appt.patientId.name || "there"},\n\n${msg}\n\n- CareClinic`,
            }
          : undefined,
      });
      await ClinicSetting.create({ key: markerKey, value: true, updatedAt: new Date() });
    }
  } catch (error) {
    console.error("Reminder scheduler error:", error.message);
  }
};

export const startReminderScheduler = () => {
  setTimeout(runAppointmentReminders, 15 * 1000);
  setInterval(runAppointmentReminders, 5 * 60 * 1000); // check every 5 minutes for due reminders
};
