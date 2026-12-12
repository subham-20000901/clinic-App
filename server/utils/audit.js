import AuditLog from "../models/AuditLog.js";

export const logActivity = async ({
  actor,
  action,
  entityType = "",
  entityId = "",
  details = "",
  meta = {},
}) => {
  try {
    await AuditLog.create({
      actorId: actor?._id || actor?.id || null,
      actorName: actor?.name || "System",
      actorRole: actor?.role || "system",
      action,
      entityType,
      entityId: entityId ? String(entityId) : "",
      details,
      meta,
    });
  } catch (error) {
    // Audit logging should never break the main request.
    console.error("Audit log error:", error.message);
  }
};
