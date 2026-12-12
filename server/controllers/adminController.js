import mongoose from "mongoose";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";
import AuditLog from "../models/AuditLog.js";
import Waitlist from "../models/Waitlist.js";
import ClinicSetting from "../models/ClinicSetting.js";
import { logActivity } from "../utils/audit.js";
import { parseDateString, getTodayUTC } from "../utils/dateUtils.js";
import { defaultDoctors } from "../utils/defaultDoctors.js";

const safeUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  createdAt: u.createdAt,
});

export const getAdminOverview = async (req, res) => {
  try {
    const today = getTodayUTC();
    const [
      totalPatients,
      totalStaff,
      totalDoctors,
      totalAppointments,
      todayAppointments,
      waitingToday,
      completedToday,
      cancelledToday,
      recentAppointments,
      openWaitlist,
    ] = await Promise.all([
      User.countDocuments({ role: "patient" }),
      User.countDocuments({ role: "staff" }),
      Doctor.countDocuments({}),
      Appointment.countDocuments({}),
      Appointment.countDocuments({ appointmentDate: today }),
      Appointment.countDocuments({ appointmentDate: today, status: "Waiting" }),
      Appointment.countDocuments({ appointmentDate: today, status: "Completed" }),
      Appointment.countDocuments({ appointmentDate: today, status: "Cancelled" }),
      Appointment.find({})
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("patientId", "name")
        .populate("doctorId", "name specialization"),
      Waitlist.countDocuments({ status: "Active" }),
    ]);

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() - i);
      days.push(d);
    }
    const trend = await Promise.all(
      days.map(async (d) => {
        const [total, completed, cancelled] = await Promise.all([
          Appointment.countDocuments({ appointmentDate: d }),
          Appointment.countDocuments({ appointmentDate: d, status: "Completed" }),
          Appointment.countDocuments({ appointmentDate: d, status: "Cancelled" }),
        ]);
        return { date: d.toISOString().slice(0, 10), total, completed, cancelled };
      })
    );

    res.json({
      stats: {
        totalPatients,
        totalStaff,
        totalDoctors,
        totalAppointments,
        todayAppointments,
        waitingToday,
        completedToday,
        cancelledToday,
        openWaitlist,
      },
      trend,
      recentAppointments,
    });
  } catch (error) {
    console.error("Admin overview error:", error.message);
    res.status(500).json({ message: "Could not load admin overview" });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const filter = {};
    if (role) filter.role = role;
    const users = await User.find(filter).sort({ createdAt: -1 }).select("name email role createdAt");
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: "Could not load users" });
  }
};

export const createStaffUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    const finalRole = role === "admin" ? "admin" : "staff";
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(400).json({ message: "Email is already registered" });

    const user = await User.create({ name, email, password, role: finalRole });
    await logActivity({
      actor: req.user,
      action: "created_user",
      entityType: "User",
      entityId: user._id,
      details: `Created ${finalRole} account for ${user.email}`,
    });
    res.status(201).json({ message: `${finalRole} account created`, user: safeUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: "Email is already registered" });
    res.status(500).json({ message: "Could not create user" });
  }
};

export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!["patient", "staff", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }
    if (String(req.user._id) === String(req.params.id) && role !== "admin") {
      return res.status(400).json({ message: "You cannot change your own admin role" });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const before = user.role;
    user.role = role;
    await user.save();
    await logActivity({
      actor: req.user,
      action: "updated_user_role",
      entityType: "User",
      entityId: user._id,
      details: `Changed ${user.email} role from ${before} to ${role}`,
    });
    res.json({ message: "Role updated", user: safeUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Could not update role" });
  }
};

export const getAllDoctorsAdmin = async (req, res) => {
  try {
    const count = await Doctor.countDocuments();
    if (count === 0) {
      await Doctor.insertMany(defaultDoctors, { ordered: false }).catch(() => {});
    }
    const doctors = await Doctor.find({}).sort({ name: 1 });
    res.json({ doctors });
  } catch (error) {
    res.status(500).json({ message: "Could not load doctors" });
  }
};

export const createDoctorAdmin = async (req, res) => {
  try {
    const { name, specialization, availableDays, availableSlots, isActive } = req.body;
    if (!name || !specialization) {
      return res.status(400).json({ message: "Name and specialization are required" });
    }
    if (!Array.isArray(availableDays) || availableDays.length === 0) {
      return res.status(400).json({ message: "availableDays must be a non-empty list" });
    }
    if (!Array.isArray(availableSlots) || availableSlots.length === 0) {
      return res.status(400).json({ message: "availableSlots must be a non-empty list" });
    }

    const doctor = await Doctor.create({
      name,
      specialization,
      availableDays,
      availableSlots,
      isActive: isActive !== false,
    });
    await logActivity({
      actor: req.user,
      action: "created_doctor",
      entityType: "Doctor",
      entityId: doctor._id,
      details: `Added doctor ${doctor.name} (${doctor.specialization})`,
    });
    res.status(201).json({ message: "Doctor created", doctor });
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ message: error.message });
    res.status(500).json({ message: "Could not create doctor" });
  }
};

export const updateDoctorAdmin = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid doctor id" });
    }
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    const { name, specialization, availableDays, availableSlots, isActive } = req.body;
    if (name !== undefined) doctor.name = name;
    if (specialization !== undefined) doctor.specialization = specialization;
    if (availableDays !== undefined) {
      if (!Array.isArray(availableDays) || availableDays.length === 0) {
        return res.status(400).json({ message: "availableDays must be a non-empty list" });
      }
      doctor.availableDays = availableDays;
    }
    if (availableSlots !== undefined) {
      if (!Array.isArray(availableSlots) || availableSlots.length === 0) {
        return res.status(400).json({ message: "availableSlots must be a non-empty list" });
      }
      doctor.availableSlots = availableSlots;
    }
    if (isActive !== undefined) doctor.isActive = Boolean(isActive);

    await doctor.save();
    await logActivity({
      actor: req.user,
      action: "updated_doctor",
      entityType: "Doctor",
      entityId: doctor._id,
      details: `Updated doctor ${doctor.name}`,
    });
    res.json({ message: "Doctor updated", doctor });
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ message: error.message });
    res.status(500).json({ message: "Could not update doctor" });
  }
};

export const deleteDoctorAdmin = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid doctor id" });
    }
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    const hasAppointments = await Appointment.exists({ doctorId: doctor._id });
    if (hasAppointments) {
      doctor.isActive = false;
      await doctor.save();
      await logActivity({
        actor: req.user,
        action: "deactivated_doctor",
        entityType: "Doctor",
        entityId: doctor._id,
        details: `Deactivated doctor ${doctor.name} (has appointment history)`,
      });
      return res.json({
        message: "Doctor has appointment history, so it was deactivated instead of deleted.",
        doctor,
      });
    }

    await doctor.deleteOne();
    await logActivity({
      actor: req.user,
      action: "deleted_doctor",
      entityType: "Doctor",
      entityId: doctor._id,
      details: `Deleted doctor ${doctor.name}`,
    });
    res.json({ message: "Doctor deleted" });
  } catch (error) {
    res.status(500).json({ message: "Could not delete doctor" });
  }
};

export const getAllAppointmentsAdmin = async (req, res) => {
  try {
    const { date, status, doctorId } = req.query;
    const filter = {};
    if (date) {
      const parsed = parseDateString(date);
      if (!parsed) return res.status(400).json({ message: "Invalid date" });
      filter.appointmentDate = parsed;
    }
    if (status) filter.status = status;
    if (doctorId && mongoose.isValidObjectId(doctorId)) filter.doctorId = doctorId;

    const appointments = await Appointment.find(filter)
      .populate("patientId", "name email")
      .populate("doctorId", "name specialization")
      .sort({ appointmentDate: -1, createdAt: -1 })
      .limit(200);
    res.json({ appointments });
  } catch (error) {
    res.status(500).json({ message: "Could not load appointments" });
  }
};

export const getAuditLogs = async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 300);
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(limit);
    res.json({ logs });
  } catch (error) {
    res.status(500).json({ message: "Could not load audit logs" });
  }
};

export const getClinicSettings = async (req, res) => {
  try {
    const settings = await ClinicSetting.find({}).sort({ key: 1 });
    const map = {};
    settings.forEach((s) => {
      map[s.key] = s.value;
    });
    res.json({
      settings: {
        clinicName: map.clinicName ?? "CareClinic",
        clinicEmail: map.clinicEmail ?? "",
        clinicPhone: map.clinicPhone ?? "",
        address: map.address ?? "",
        workingHours: map.workingHours ?? "Mon-Fri 9:00 AM - 5:00 PM",
        slotDurationMinutes: map.slotDurationMinutes ?? 30,
        ...map,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Could not load settings" });
  }
};

export const updateClinicSettings = async (req, res) => {
  try {
    const updates = req.body && typeof req.body === "object" ? req.body : {};
    const allowed = [
      "clinicName",
      "clinicEmail",
      "clinicPhone",
      "address",
      "workingHours",
      "slotDurationMinutes",
    ];
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        await ClinicSetting.findOneAndUpdate(
          { key },
          { value: updates[key], updatedAt: new Date() },
          { upsert: true }
        );
      }
    }
    await logActivity({
      actor: req.user,
      action: "updated_settings",
      entityType: "ClinicSetting",
      details: "Updated clinic settings",
    });
    const settings = await ClinicSetting.find({});
    const map = {};
    settings.forEach((s) => {
      map[s.key] = s.value;
    });
    res.json({ message: "Settings saved", settings: map });
  } catch (error) {
    res.status(500).json({ message: "Could not save settings" });
  }
};

export const getDoctorAnalytics = async (req, res) => {
  try {
    const { doctorId, from, to } = req.query;
    const match = {};
    if (doctorId && mongoose.isValidObjectId(doctorId)) {
      match.doctorId = new mongoose.Types.ObjectId(doctorId);
    }
    if (from || to) {
      match.appointmentDate = {};
      if (from) {
        const d = parseDateString(from);
        if (d) match.appointmentDate.$gte = d;
      }
      if (to) {
        const d = parseDateString(to);
        if (d) match.appointmentDate.$lte = d;
      }
      if (Object.keys(match.appointmentDate).length === 0) delete match.appointmentDate;
    }

    const byDoctor = await Appointment.aggregate([
      { $match: match },
      { $group: { _id: { doctorId: "$doctorId", status: "$status" }, count: { $sum: 1 } } },
    ]);

    const doctorIds = [...new Set(byDoctor.map((x) => String(x._id.doctorId)))].filter((id) =>
      mongoose.isValidObjectId(id)
    );
    const doctors = await Doctor.find({ _id: { $in: doctorIds } }).select("name specialization isActive");
    const doctorMap = Object.fromEntries(doctors.map((d) => [String(d._id), d]));

    const statsByDoctor = {};
    for (const row of byDoctor) {
      const id = String(row._id.doctorId);
      if (!statsByDoctor[id]) {
        const d = doctorMap[id];
        statsByDoctor[id] = {
          doctorId: id,
          name: d?.name || "Unknown",
          specialization: d?.specialization || "",
          total: 0,
          waiting: 0,
          checkedIn: 0,
          completed: 0,
          cancelled: 0,
        };
      }
      statsByDoctor[id].total += row.count;
      const s = row._id.status;
      if (s === "Waiting") statsByDoctor[id].waiting += row.count;
      if (s === "Checked In") statsByDoctor[id].checkedIn += row.count;
      if (s === "Completed") statsByDoctor[id].completed += row.count;
      if (s === "Cancelled") statsByDoctor[id].cancelled += row.count;
    }

    const perDoctor = Object.values(statsByDoctor)
      .map((d) => ({ ...d, completionRate: d.total ? Math.round((d.completed / d.total) * 100) : 0 }))
      .sort((a, b) => b.total - a.total);

    const today = getTodayUTC();
    const end = match.appointmentDate?.$lte || today;
    const start =
      match.appointmentDate?.$gte ||
      (() => {
        const d = new Date(end);
        d.setUTCDate(d.getUTCDate() - 13);
        return d;
      })();

    const daily = await Appointment.aggregate([
      { $match: { ...match, appointmentDate: { $gte: start, $lte: end } } },
      { $group: { _id: { date: "$appointmentDate", status: "$status" }, count: { $sum: 1 } } },
    ]);

    const byDate = {};
    for (const row of daily) {
      const key = new Date(row._id.date).toISOString().slice(0, 10);
      if (!byDate[key]) {
        byDate[key] = { date: key, total: 0, completed: 0, cancelled: 0, waiting: 0, checkedIn: 0 };
      }
      byDate[key].total += row.count;
      if (row._id.status === "Completed") byDate[key].completed += row.count;
      if (row._id.status === "Cancelled") byDate[key].cancelled += row.count;
      if (row._id.status === "Waiting") byDate[key].waiting += row.count;
      if (row._id.status === "Checked In") byDate[key].checkedIn += row.count;
    }
    const trend = Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));

    const totals = perDoctor.reduce(
      (acc, d) => {
        acc.total += d.total;
        acc.completed += d.completed;
        acc.cancelled += d.cancelled;
        acc.waiting += d.waiting;
        acc.checkedIn += d.checkedIn;
        return acc;
      },
      { total: 0, completed: 0, cancelled: 0, waiting: 0, checkedIn: 0 }
    );

    res.json({ totals, perDoctor, trend });
  } catch (error) {
    console.error("Doctor analytics error:", error.message);
    res.status(500).json({ message: "Could not load analytics" });
  }
};
