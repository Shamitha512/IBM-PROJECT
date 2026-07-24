import type { Request, Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";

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

    const context = buildWorkspaceSummary(body);

    try {
      const reply = await callMistral(message, context);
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
