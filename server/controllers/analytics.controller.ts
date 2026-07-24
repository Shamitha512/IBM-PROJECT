import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import ActivityLog from "../models/ActivityLog";
import Task from "../models/Task";
import Meeting from "../models/Meeting";

// Minimal synthetic base — only used as a light background so brand-new accounts
// aren't completely empty. Kept very low so real user data always dominates.
function getSyntheticBaseActivity(userId: string, dateStr: string) {
  let hash = 0;
  const seed = `${userId}-${dateStr}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  hash = Math.abs(hash);

  const dayOfWeek = new Date(dateStr).getDay();
  const baseProb = dayOfWeek === 0 || dayOfWeek === 6 ? 0.15 : 0.30; // much lower than before
  const pseudoRandom = (hash % 100) / 100;

  if (pseudoRandom > baseProb) {
    return { count: 0, tasks: 0, meetings: 0, ai: 0 };
  }

  // Very small synthetic counts (max 1 per category) so real data visibly stands out
  const tasks = hash % 2;           // 0 or 1
  const meetings = (hash >> 2) % 2; // 0 or 1
  const ai = (hash >> 3) % 2;       // 0 or 1
  const count = tasks + meetings + ai;

  return { count, tasks, meetings, ai };
}

export const getAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // ── 1. Fetch ALL real activity logs for the user ──────────────────────────
    const realLogs = await ActivityLog.find({ user: userId });

    // Build per-day map (for heatmap)
    const realLogMap: Record<string, { count: number; tasks: number; meetings: number; ai: number }> = {};

    // Build per-hour map (for hourly distribution) using real timestamps
    const hourlyMap: Record<number, number> = {};
    for (let h = 0; h < 24; h++) hourlyMap[h] = 0;

    realLogs.forEach((log) => {
      // Per-day aggregation
      if (!realLogMap[log.date]) {
        realLogMap[log.date] = { count: 0, tasks: 0, meetings: 0, ai: 0 };
      }
      realLogMap[log.date].count += log.count;
      if (log.action.startsWith("task")) realLogMap[log.date].tasks += log.count;
      else if (log.action.startsWith("meeting")) realLogMap[log.date].meetings += log.count;
      else if (log.action.startsWith("ai")) realLogMap[log.date].ai += log.count;

      // Per-hour aggregation (use real timestamp hour)
      if (log.timestamp) {
        const hour = new Date(log.timestamp).getHours();
        hourlyMap[hour] = (hourlyMap[hour] || 0) + log.count;
      }
    });

    // ── 2. Build 365-day heatmap ──────────────────────────────────────────────
    const heatmap: Array<{
      date: string;
      count: number;
      level: 0 | 1 | 2 | 3 | 4;
      details: { tasks: number; meetings: number; ai: number };
      isReal: boolean;
    }> = [];

    const today = new Date();
    let totalContributions = 0;
    let activeDaysCount = 0;
    let realActivityDays = 0;

    for (let i = 364; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];

      const realData = realLogMap[dateStr];
      const synthetic = !realData ? getSyntheticBaseActivity(userId.toString(), dateStr) : { count: 0, tasks: 0, meetings: 0, ai: 0 };

      const tasksCount = (realData?.tasks ?? 0) + synthetic.tasks;
      const meetingsCount = (realData?.meetings ?? 0) + synthetic.meetings;
      const aiCount = (realData?.ai ?? 0) + synthetic.ai;
      const totalDayCount = tasksCount + meetingsCount + aiCount;
      const isReal = !!realData && realData.count > 0;

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (totalDayCount > 0 && totalDayCount <= 2) level = 1;
      else if (totalDayCount > 2 && totalDayCount <= 5) level = 2;
      else if (totalDayCount > 5 && totalDayCount <= 8) level = 3;
      else if (totalDayCount > 8) level = 4;

      if (isReal) {
        activeDaysCount++;
        totalContributions += totalDayCount;
        realActivityDays++;
      }

      heatmap.push({
        date: dateStr,
        count: totalDayCount,
        level,
        details: { tasks: tasksCount, meetings: meetingsCount, ai: aiCount },
        isReal,
      });
    }

    // ── 3. Compute Streaks ────────────────────────────────────────────────────
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    heatmap.forEach((day) => {
      if (day.isReal) {
        tempStreak++;
        if (tempStreak > longestStreak) longestStreak = tempStreak;
      } else {
        tempStreak = 0;
      }
    });

    let walk = heatmap.length - 1;
    if (walk >= 0 && !heatmap[walk].isReal) {
      walk--;
    }
    while (walk >= 0 && heatmap[walk].isReal) {
      currentStreak++;
      walk--;
    }

    // ── 4. Tasks + Meetings for focus metrics ─────────────────────────────────
    const allTasks = await Task.find({ user: userId });
    const allMeetings = await Meeting.find({ user: userId });

    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter((t) => t.status === "Completed").length;
    const highPriorityCount = allTasks.filter((t) => t.priority === "High" && t.status !== "Completed").length;
    const overdueCount = allTasks.filter((t) => t.status !== "Completed" && t.dueDate && new Date(t.dueDate) < new Date()).length;

    const completionRatio = totalTasks > 0 ? (completedTasks / totalTasks) * 50 : 35;
    const streakBonus = Math.min(currentStreak * 3, 25);
    const overduePenalty = Math.min(overdueCount * 5, 25);
    const focusScore = Math.max(10, Math.min(100, Math.round(completionRatio + streakBonus + 25 - overduePenalty)));

    let burnoutRisk: "Low" | "Moderate" | "High" = "Low";
    if (overdueCount > 3 || (highPriorityCount > 4 && focusScore < 50)) {
      burnoutRisk = "High";
    } else if (overdueCount > 1 || highPriorityCount > 2) {
      burnoutRisk = "Moderate";
    }

    // ── 5. Real hourly distribution (0–23 hrs) from ActivityLog timestamps ────
    const maxHourlyRaw = Math.max(...Object.values(hourlyMap), 1);
    const hasRealHourlyData = Object.values(hourlyMap).some((v) => v > 0);

    const hourlyDistribution = Array.from({ length: 24 }, (_, hour) => {
      let intensity: number;
      if (hasRealHourlyData) {
        // Scale real data to 0–100
        intensity = Math.round((hourlyMap[hour] / maxHourlyRaw) * 100);
      } else {
        // Minimal synthetic fallback for new accounts — visual only indicator
        const isPeak = (hour >= 9 && hour <= 12) || (hour >= 14 && hour <= 17);
        intensity = isPeak ? 25 + ((hour * 3) % 15) : 5 + ((hour * 2) % 8);
      }
      return {
        hour: `${hour.toString().padStart(2, "0")}:00`,
        intensity,
        isReal: hasRealHourlyData,
        rawCount: hourlyMap[hour] ?? 0,
      };
    });

    // ── 6. Category breakdown ─────────────────────────────────────────────────
    const categoryMap: Record<string, { total: number; completed: number }> = {};
    allTasks.forEach((t) => {
      const cat = t.category || "General";
      if (!categoryMap[cat]) categoryMap[cat] = { total: 0, completed: 0 };
      categoryMap[cat].total++;
      if (t.status === "Completed") categoryMap[cat].completed++;
    });

    const categoryBreakdown = Object.keys(categoryMap).map((cat) => ({
      category: cat,
      total: categoryMap[cat].total,
      completed: categoryMap[cat].completed,
    }));

    // ── 7. Recent 7-day velocity ──────────────────────────────────────────────
    const hasRealVelocityData = heatmap.slice(-7).some((day) => day.isReal);
    const recentWeeklyVelocity = heatmap.slice(-7).map((day) => ({
      day: new Date(day.date).toLocaleDateString("en-US", { weekday: "short" }),
      date: day.date,
      count: hasRealVelocityData ? (day.isReal ? day.count : 0) : day.count,
      isReal: day.isReal,
    }));

    // ── 8. AI usage stats from ActivityLog ───────────────────────────────────
    const aiLogs = realLogs.filter((l) => l.action.startsWith("ai"));
    const totalAiQueries = realLogs.filter((l) => l.action === "ai_query").reduce((s, l) => s + l.count, 0);
    const totalSchedulesGenerated = realLogs.filter((l) => l.action === "ai_schedule").reduce((s, l) => s + l.count, 0);
    const totalDeconstructsRun = realLogs.filter((l) => l.action === "ai_deconstruct").reduce((s, l) => s + l.count, 0);

    // Build 7-day AI activity breakdown
    const recentAiActivity = heatmap.slice(-7).map((day) => ({
      date: day.date,
      count: day.details.ai,
    }));

    const aiActiveDays = recentAiActivity.filter((d) => d.count > 0).length;
    const avgDailyAiUsage = aiActiveDays > 0
      ? parseFloat((aiLogs.reduce((s, l) => s + l.count, 0) / Math.max(realActivityDays, 1)).toFixed(1))
      : 0;

    const pendingMeetingSummaries = allMeetings.filter((m) => !m.summary).length;
    const totalMeetingsProcessed = allMeetings.filter((m) => !!m.summary).length;

    return res.status(200).json({
      success: true,
      heatmap,
      isBootstrapped: realActivityDays === 0,
      realActivityDays,
      streaks: {
        currentStreak,
        longestStreak,
        totalActiveDays: activeDaysCount,
        totalContributions,
      },
      focusMetrics: {
        focusScore,
        burnoutRisk,
        completedTasks,
        totalTasks,
        overdueCount,
        highPriorityCount,
        meetingsProcessed: totalMeetingsProcessed,
        pendingMeetingSummaries,
      },
      hourlyDistribution,
      categoryBreakdown,
      recentWeeklyVelocity,
      aiStats: {
        totalAiQueries,
        totalSchedulesGenerated,
        totalDeconstructsRun,
        avgDailyAiUsage,
        recentAiActivity,
        totalLogsTracked: realLogs.length,
      },
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

export const logManualActivity = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const { action, count, metadata } = req.body;
    if (!action) return res.status(400).json({ message: "Action is required" });

    const todayStr = new Date().toISOString().split("T")[0];
    const log = await ActivityLog.create({
      user: userId,
      action,
      count: count || 1,
      date: todayStr,
      timestamp: new Date(),
      metadata,
    });

    return res.status(201).json({ success: true, log });
  } catch (error) {
    console.error("Error logging manual activity:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
