import mongoose from "mongoose";

const clinicSettingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: mongoose.Schema.Types.Mixed, default: null },
  updatedAt: { type: Date, default: Date.now },
});

const ClinicSetting = mongoose.model("ClinicSetting", clinicSettingSchema);
export default ClinicSetting;
