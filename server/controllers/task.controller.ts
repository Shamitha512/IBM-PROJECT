import { Request, Response } from "express";
import Task from "../models/Task";
import { logUserActivity } from "../utils/activityLogger";

// Create Task
export const createTask = async (req: Request, res: Response) => {
  try {
    const { title, description, category, priority, status, dueDate } = req.body;

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const task = await Task.create({
      title,
      description,
      category,
      priority,
      status,
      dueDate,
      completed: status === "Completed",
      user: userId,
    });

    await logUserActivity(userId, "task_created", 1, { taskId: task._id, title });
    if (status === "Completed") {
      await logUserActivity(userId, "task_completed", 1, { taskId: task._id, title });
    }

    return res.status(201).json({
      message: "Task created successfully",
      task,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// Get All Tasks
export const getTasks = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    const tasks = await Task.find({ user: userId }).sort({
      createdAt: -1,
    });

    return res.status(200).json(tasks);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// Get Single Task
export const getTaskById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const userId = req.user?.id;

    const task = await Task.findOne({
      _id: id,
      user: userId,
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    return res.status(200).json(task);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// Update Task
export const updateTask = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const userId = req.user?.id;

    const existingTask = await Task.findOne({ _id: id, user: userId });

    const updatedTask = await Task.findOneAndUpdate(
      {
        _id: id,
        user: userId,
      },
      {
        ...req.body,
        completed: req.body.status === "Completed",
      },
      {
        new: true,
      }
    );

    if (!updatedTask) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    if (userId) {
      if (req.body.status === "Completed" && existingTask?.status !== "Completed") {
        await logUserActivity(userId, "task_completed", 1, { taskId: id, title: updatedTask.title });
      } else {
        await logUserActivity(userId, "task_updated", 1, { taskId: id, title: updatedTask.title });
      }
    }

    return res.status(200).json({
      message: "Task updated successfully",
      task: updatedTask,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// Delete Task
export const deleteTask = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const userId = req.user?.id;

    const deletedTask = await Task.findOneAndDelete({
      _id: id,
      user: userId,
    });

    if (!deletedTask) {
      return res.status(404).json({
        message: "Task not found",
      });
    }

    return res.status(200).json({
      message: "Task deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};