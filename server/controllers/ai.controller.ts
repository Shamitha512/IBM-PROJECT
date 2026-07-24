import type { Request, Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import Task from "../models/Task";
import { logUserActivity } from "../utils/activityLogger";

interface ChatRequestBody {
  message?: string;
  workspace?: {
    totalTasks?: number;
    overdueTasks?: number;
    highPriorityTasks?: number;
    upcomingTasks?: Array<{ title: string; status?: string; priority?: string; dueDate?: string | null }>;
    meetings?: Array<{ title: string; summary?: string | null; actionItems?: string[] }>;
  };
  history?: Array<{ role: "user" | "assistant"; text: string }>;
}

function buildSystemPrompt() {
  return [
    "You are ManageMe Bot, a concise and helpful workspace assistant.",
    "Use the provided workspace context to answer naturally.",
    "Do not repeat the same phrase in every answer.",
    "Keep responses short, specific, and conversational.",
    "Give one practical suggestion when appropriate.",
  ].join(" ");
}

function buildWorkspaceSummary(body: ChatRequestBody) {
  const workspace = body.workspace ?? {};
  const upcomingTasks = workspace.upcomingTasks ?? [];
  const meetings = workspace.meetings ?? [];

  return JSON.stringify({
    totalTasks: workspace.totalTasks ?? 0,
    overdueTasks: workspace.overdueTasks ?? 0,
    highPriorityTasks: workspace.highPriorityTasks ?? 0,
    upcomingTasks,
    meetings,
    history: body.history?.slice(-6) ?? [],
  });
}

function getMlServiceUrl() {
  return process.env.ML_SERVICE_URL?.replace(/\/$/, "");
}

async function callMlService(body: ChatRequestBody) {
  const serviceUrl = getMlServiceUrl();

  if (!serviceUrl) {
    throw new Error("ML_SERVICE_URL is missing");
  }

  const response = await fetch(`${serviceUrl}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`ML service error: ${response.status} ${errorText}`);
  }

  const payload = (await response.json()) as { reply?: string };
  const reply = payload.reply?.trim();

  if (!reply) {
    throw new Error("ML service returned an empty reply");
  }

  return reply;
}

async function callMistral(message: string, context: string) {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    throw new Error("MISTRAL_API_KEY is missing");
  }

  const model = process.env.MISTRAL_MODEL ?? "mistral-small-latest";
  const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      max_tokens: 220,
      messages: [
        { role: "system", content: buildSystemPrompt() },
        { role: "system", content: `Workspace context: ${context}` },
        { role: "user", content: message },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Mistral API error: ${response.status} ${errorText}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  return payload.choices?.[0]?.message?.content?.trim() ?? "I could not generate a reply.";
}

function localFallback(body: ChatRequestBody) {
  const message = (body.message ?? "").toLowerCase();
  const totalTasks = body.workspace?.totalTasks ?? 0;
  const overdueTasks = body.workspace?.overdueTasks ?? 0;
  const highPriorityTasks = body.workspace?.highPriorityTasks ?? 0;
  const nextTask = body.workspace?.upcomingTasks?.[0]?.title;
  const nextMeeting = body.workspace?.meetings?.find((meeting) => !meeting.summary)?.title;

  if (message.includes("today") || message.includes("plan")) {
    return overdueTasks > 0
      ? `Start with the overdue work first. ${overdueTasks} item(s) need attention.`
      : nextTask
        ? `Work on ${nextTask} first.`
        : "You look clear right now.";
  }

  if (message.includes("task")) {
    return nextTask ? `Your next task is ${nextTask}.` : "No active tasks right now.";
  }

  if (message.includes("meeting")) {
    return nextMeeting ? `Review ${nextMeeting} next.` : "No meeting needs attention right now.";
  }

  if (message.includes("urgent") || message.includes("priority")) {
    return highPriorityTasks > 0
      ? `You have ${highPriorityTasks} high-priority task(s) to handle.`
      : "Nothing urgent is standing out.";
  }

  return `I’m tracking ${totalTasks} task(s). ${nextTask ? `Next up: ${nextTask}.` : "No pending task stands out."}`;
}

export const chatWithBot = async (req: Request, res: Response) => {
  try {
    const authRequest = req as AuthRequest;
    if (!authRequest.user?.id) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const body = req.body as ChatRequestBody;
    const message = body.message?.trim();

    if (!message) {
      return res.status(400).json({ message: "Message is required" });
    }

    // Log AI activity
    await logUserActivity(authRequest.user.id, "ai_query", 1, { query: message.slice(0, 50) });

    const context = buildWorkspaceSummary(body);

    try {
      const reply = await callMlService(body).catch(async (error) => {
        console.warn("ML service unavailable, falling back to direct Mistral call:", error);
        return callMistral(message, context);
      });
      return res.status(200).json({ reply });
    } catch (error) {
      console.error("Mistral chat fallback:", error);
      return res.status(200).json({ reply: localFallback(body) });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// AI Schedule Planner Generator
export const generateSchedule = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const tasks = await Task.find({ user: userId, status: { $ne: "Completed" } }).sort({ priority: -1, dueDate: 1 });

    const serviceUrl = getMlServiceUrl();
    if (serviceUrl) {
      try {
        const mlRes = await fetch(`${serviceUrl}/schedule`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tasks }),
        });
        if (mlRes.ok) {
          const scheduleData = await mlRes.json();
          await logUserActivity(userId, "ai_schedule", 1);
          return res.status(200).json(scheduleData);
        }
      } catch (err) {
        console.warn("ML service schedule fallback:", err);
      }
    }

    // Fallback schedule generator
    const slots = [];
    let startHour = 9;

    function formatHour(h: number) {
      const period = h < 12 ? "AM" : "PM";
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${h12.toString().padStart(2, "0")}:00 ${period}`;
    }

    if (tasks.length === 0) {
      slots.push({
        time: `${formatHour(9)} - ${formatHour(10)}`,
        title: "Workspace Setup & Brainstorming",
        type: "Focus Block",
        reason: "No pending tasks found. Use this time to outline project goals.",
      });
    } else {
      tasks.slice(0, 6).forEach((t, i) => {
        slots.push({
          time: `${formatHour(startHour)} - ${formatHour(startHour + 1)}`,
          title: `Focus: ${t.title}`,
          type: t.priority === "High" ? "Deep Focus" : "Standard Work",
          priority: t.priority,
          category: t.category,
          reason: `${t.priority} priority item under ${t.category || "General"}${t.dueDate ? `. Due: ${new Date(t.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}.`,
        });
        startHour += 1;
        if (i === 1) {
          slots.push({
            time: `${formatHour(startHour)} - ${formatHour(startHour)}`.replace(":00", ":15").replace(/ - \d+:00 (AM|PM)/, ` - ${formatHour(startHour).replace(":00", ":15")}`),
            title: "Hydration & Cognitive Break",
            type: "Rest",
            reason: "Short interval to reset focus and reduce burnout risk.",
          });
          startHour += 0; // break doesn't consume a full hour slot
        }
      });

      // Add wrap-up block
      slots.push({
        time: `${formatHour(startHour)} - ${formatHour(startHour + 1)}`,
        title: "Review, Notes & Daily Wrap-up",
        type: "Review",
        reason: "Consolidate progress, update task statuses and plan for tomorrow.",
      });
    }

    await logUserActivity(userId, "ai_schedule", 1);

    return res.status(200).json({
      success: true,
      summary: "AI Auto-Schedule generated based on task priorities and deadline telemetry.",
      slots,
    });
  } catch (error) {
    console.error("Error generating schedule:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// AI Task Deconstructor (Break complex task into subtasks)
export const deconstructTask = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const { taskId, title, description } = req.body;
    let targetTitle = title;
    let targetDesc = description;

    if (taskId) {
      const taskDoc = await Task.findOne({ _id: taskId, user: userId });
      if (taskDoc) {
        targetTitle = taskDoc.title;
        targetDesc = taskDoc.description;
      }
    }

    if (!targetTitle) {
      return res.status(400).json({ message: "Task title or valid taskId is required" });
    }

    const serviceUrl = getMlServiceUrl();
    if (serviceUrl) {
      try {
        const mlRes = await fetch(`${serviceUrl}/deconstruct`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: targetTitle, description: targetDesc }),
        });
        if (mlRes.ok) {
          const deconstructData = await mlRes.json();
          await logUserActivity(userId, "ai_deconstruct", 1);
          return res.status(200).json(deconstructData);
        }
      } catch (err) {
        console.warn("ML service deconstruct fallback:", err);
      }
    }

    // Smart Fallback Deconstruction
    const subtasks = [
      { title: `Define requirements & scope for ${targetTitle}`, priority: "High", category: "Planning", duration: "30 mins" },
      { title: `Execute core implementation steps`, priority: "High", category: "Execution", duration: "60 mins" },
      { title: `Perform testing, edge-case verification & review`, priority: "Medium", category: "QA", duration: "30 mins" },
      { title: `Finalize documentation & mark milestone complete`, priority: "Low", category: "Documentation", duration: "15 mins" },
    ];

    await logUserActivity(userId, "ai_deconstruct", 1);

    return res.status(200).json({
      success: true,
      originalTask: targetTitle,
      suggestedSubtasks: subtasks,
      totalEstimatedTime: "2.25 hours",
    });
  } catch (error) {
    console.error("Error deconstructing task:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
