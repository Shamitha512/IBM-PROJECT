import { Request, Response } from "express";
import Task from "../models/Task";

export const getDashboard = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);

    tomorrow.setDate(today.getDate() + 1);

    const totalTasks = await Task.countDocuments({
      user: userId,
    });

    const todoTasks = await Task.countDocuments({
      user: userId,
      status: "Todo",
    });

    const inProgressTasks = await Task.countDocuments({
      user: userId,
      status: "In Progress",
    });

    const completedTasks = await Task.countDocuments({
      user: userId,
      status: "Completed",
    });

    const highPriorityTasks = await Task.countDocuments({
      user: userId,
      priority: "High",
    });

    const overdueTasks = await Task.countDocuments({
      user: userId,
      dueDate: { $lt: today },
      status: { $ne: "Completed" },
    });

    const dueTodayTasks = await Task.countDocuments({
      user: userId,
      dueDate: {
        $gte: today,
        $lt: tomorrow,
      },
    });

    const upcomingTasks = await Task.find({
      user: userId,
      dueDate: { $gte: today },
      status: { $ne: "Completed" },
    })
      .sort({ dueDate: 1 })
      .limit(5);

    return res.status(200).json({
      totalTasks,
      todoTasks,
      inProgressTasks,
      completedTasks,
      highPriorityTasks,
      overdueTasks,
      dueTodayTasks,
      upcomingTasks,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};