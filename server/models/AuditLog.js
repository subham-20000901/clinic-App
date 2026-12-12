import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  actorName: { type: String, default: "" },
  actorRole: { type: String, default: "" },
  action: { type: String, required: true },
  entityType: { type: String, default: "" },
  entityId: { type: String, default: "" },
  details: { type: String, default: "" },
  meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now },
});

auditLogSchema.index({ createdAt: -1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);
export default AuditLog;
