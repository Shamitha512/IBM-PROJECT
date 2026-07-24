from __future__ import annotations

import json
import os
from typing import Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

load_dotenv()

app = FastAPI(title="IBM Project ML Service", version="1.1.0")


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    text: str


class TaskContext(BaseModel):
    title: str
    description: str | None = None
    status: str | None = None
    priority: str | None = None
    category: str | None = None
    dueDate: str | None = None


class MeetingContext(BaseModel):
    title: str
    summary: str | None = None
    actionItems: list[str] = Field(default_factory=list)


class WorkspaceContext(BaseModel):
    totalTasks: int = 0
    overdueTasks: int = 0
    highPriorityTasks: int = 0
    upcomingTasks: list[TaskContext] = Field(default_factory=list)
    meetings: list[MeetingContext] = Field(default_factory=list)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    workspace: WorkspaceContext = Field(default_factory=WorkspaceContext)
    history: list[ChatMessage] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str


class ScheduleRequest(BaseModel):
    tasks: list[TaskContext] = Field(default_factory=list)


class ScheduleSlot(BaseModel):
    time: str
    title: str
    type: str
    priority: str | None = None
    category: str | None = None
    reason: str


class ScheduleResponse(BaseModel):
    success: bool
    summary: str
    slots: list[ScheduleSlot]


class DeconstructRequest(BaseModel):
    title: str
    description: str | None = None


class SubtaskItem(BaseModel):
    title: str
    priority: str
    category: str
    duration: str


class DeconstructResponse(BaseModel):
    success: bool
    originalTask: str
    suggestedSubtasks: list[SubtaskItem]
    totalEstimatedTime: str


def build_system_prompt() -> str:
    return (
        "You are ManageMe Bot, a concise but human workspace assistant. "
        "Speak like a helpful bot, not a template. "
        "Use the workspace context to answer directly, mention the next useful action, "
        "and keep the reply short, friendly, and specific."
    )


def summarize_workspace(payload: ChatRequest) -> str:
    workspace = payload.workspace
    preview = {
        "totalTasks": workspace.totalTasks,
        "overdueTasks": workspace.overdueTasks,
        "highPriorityTasks": workspace.highPriorityTasks,
        "upcomingTasks": [task.model_dump() for task in workspace.upcomingTasks[:5]],
        "meetings": [meeting.model_dump() for meeting in workspace.meetings[:5]],
        "history": [message.model_dump() for message in payload.history[-6:]],
    }
    return json.dumps(preview, ensure_ascii=False)


def local_fallback(payload: ChatRequest) -> str:
    message = payload.message.lower()
    workspace = payload.workspace
    next_task = payload.workspace.upcomingTasks[0].title if payload.workspace.upcomingTasks else None
    next_meeting = next((meeting.title for meeting in workspace.meetings if not meeting.summary), None)

    if "today" in message or "plan" in message:
        if workspace.overdueTasks > 0:
            return f"Start with the overdue work first. {workspace.overdueTasks} item(s) need attention."
        if next_task:
            return f"Work on {next_task} first."
        return "You look clear right now."

    if "task" in message:
        return f"Your next task is {next_task}." if next_task else "No active tasks right now."

    if "meeting" in message:
        return f"Review {next_meeting} next." if next_meeting else "No meeting needs attention right now."

    if "urgent" in message or "priority" in message:
        return (
            f"You have {workspace.highPriorityTasks} high-priority task(s) to handle."
            if workspace.highPriorityTasks > 0
            else "Nothing urgent is standing out."
        )

    return (
        f"I’m tracking {workspace.totalTasks} task(s). "
        f"{f'Next up: {next_task}.' if next_task else 'No pending task stands out.'}"
    )


async def call_mistral(payload: ChatRequest) -> str:
    api_key = os.getenv("MISTRAL_API_KEY")
    if not api_key:
        raise HTTPException(status_code=503, detail="MISTRAL_API_KEY is missing")

    model = os.getenv("MISTRAL_MODEL", "mistral-small-latest")
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            "https://api.mistral.ai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "temperature": 0.7,
                "max_tokens": 220,
                "messages": [
                    {"role": "system", "content": build_system_prompt()},
                    {"role": "system", "content": f"Workspace context: {summarize_workspace(payload)}"},
                    *[
                        {
                            "role": message.role,
                            "content": message.text,
                        }
                        for message in payload.history[-6:]
                    ],
                    {"role": "user", "content": payload.message},
                ],
            },
        )

    if not response.is_success:
        raise HTTPException(status_code=502, detail=f"Mistral API error: {response.status_code} {response.text}")

    data = response.json()
    reply = data.get("choices", [{}])[0].get("message", {}).get("content", "").strip()
    if not reply:
        raise HTTPException(status_code=502, detail="Mistral returned an empty reply")

    return reply


@app.get("/")
async def root() -> dict[str, str]:
    return {"status": "ok", "service": "IBM Project ML Service"}


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "healthy"}


@app.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest) -> ChatResponse:
    try:
        reply = await call_mistral(payload)
    except Exception:
        reply = local_fallback(payload)

    return ChatResponse(reply=reply)


@app.post("/schedule", response_model=ScheduleResponse)
async def schedule(payload: ScheduleRequest) -> ScheduleResponse:
    slots: list[ScheduleSlot] = []
    start_hour = 9

    if not payload.tasks:
        slots.append(
            ScheduleSlot(
                time="09:00 AM - 10:00 AM",
                title="Workspace Strategy & Backlog Planning",
                type="Planning",
                reason="No active tasks in queue. Review project objectives.",
            )
        )
    else:
        for i, t in enumerate(payload.tasks[:5]):
            t_str = f"{start_hour:02d}:00 AM - {(start_hour + 1):02d}:00 AM"
            slots.append(
                ScheduleSlot(
                    time=t_str,
                    title=f"Focus: {t.title}",
                    type="Deep Focus" if t.priority == "High" else "Standard Execution",
                    priority=t.priority,
                    category=t.category,
                    reason=f"Priority task in category '{t.category or 'General'}'",
                )
            )
            start_hour += 1
            if i == 1:
                slots.append(
                    ScheduleSlot(
                        time=f"{start_hour:02d}:00 AM - {start_hour:02d}:15 AM",
                        title="Cognitive Break & Hydration",
                        type="Rest",
                        reason="Focus preservation break to prevent burnout.",
                    )
                )

    return ScheduleResponse(
        success=True,
        summary="AI Auto-Schedule generated based on task priorities and execution history.",
        slots=slots,
    )


@app.post("/deconstruct", response_model=DeconstructResponse)
async def deconstruct(payload: DeconstructRequest) -> DeconstructResponse:
    subtasks = [
        SubtaskItem(
            title=f"Scope out key specs for {payload.title}",
            priority="High",
            category="Planning",
            duration="30 mins",
        ),
        SubtaskItem(
            title=f"Implement core logic for {payload.title}",
            priority="High",
            category="Development",
            duration="60 mins",
        ),
        SubtaskItem(
            title="Verify functionality & edge cases",
            priority="Medium",
            category="Testing",
            duration="30 mins",
        ),
        SubtaskItem(
            title="Update workspace docs & close task",
            priority="Low",
            category="Documentation",
            duration="15 mins",
        ),
    ]

    return DeconstructResponse(
        success=True,
        originalTask=payload.title,
        suggestedSubtasks=subtasks,
        totalEstimatedTime="2.25 hours",
    )