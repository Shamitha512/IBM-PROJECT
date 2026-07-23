import { Request, Response } from "express";
import Meeting from "../models/Meeting";

// Upload Meeting
export const uploadMeeting = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const { title } = req.body;

    if (!title) {
      return res.status(400).json({
        message: "Meeting title is required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Meeting file is required",
      });
    }

    const meeting = await Meeting.create({
      title,
      fileUrl: req.file.path,
      transcript: "",
      summary: "",
      actionItems: [],
      user: userId,
    });

    return res.status(201).json({
      success: true,
      message: "Meeting uploaded successfully",
      meeting,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// Get All Meetings
export const getMeetings = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    const meetings = await Meeting.find({
      user: userId,
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: meetings.length,
      meetings,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// Get Meeting By ID
export const getMeetingById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const meeting = await Meeting.findOne({
      _id: id,
      user: req.user?.id,
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found",
      });
    }

    return res.status(200).json({
      success: true,
      meeting,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// Delete Meeting
export const deleteMeeting = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const meeting = await Meeting.findOneAndDelete({
      _id: id,
      user: req.user?.id,
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: "Meeting not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Meeting deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};