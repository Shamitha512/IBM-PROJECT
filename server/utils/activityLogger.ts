import ActivityLog from "../models/ActivityLog";

export async function logUserActivity(
  userId: string,
  action: "task_created" | "task_completed" | "task_updated" | "meeting_uploaded" | "meeting_transcribed" | "ai_query" | "ai_schedule" | "ai_deconstruct",
  count: number = 1,
  metadata?: Record<string, unknown>
) {
  try {
    const todayStr = new Date().toISOString().split("T")[0];

    await ActivityLog.create({
      user: userId,
      action,
      count,
      date: todayStr,
      timestamp: new Date(),
      metadata,
    });
  } catch (error) {
    console.error("Error logging user activity:", error);
  }
}
