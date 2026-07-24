import mongoose, { Document, Schema } from "mongoose";

export interface IActivityLog extends Document {
  user: mongoose.Types.ObjectId;
  action: "task_created" | "task_completed" | "task_updated" | "meeting_uploaded" | "meeting_transcribed" | "ai_query" | "ai_schedule" | "ai_deconstruct";
  count: number;
  date: string; // YYYY-MM-DD format for easy daily aggregation
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        "task_created",
        "task_completed",
        "task_updated",
        "meeting_uploaded",
        "meeting_transcribed",
        "ai_query",
        "ai_schedule",
        "ai_deconstruct",
      ],
    },
    count: {
      type: Number,
      default: 1,
    },
    date: {
      type: String,
      required: true,
      index: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient user date querying
activityLogSchema.index({ user: 1, date: 1 });
activityLogSchema.index({ user: 1, action: 1 });

export default mongoose.model<IActivityLog>("ActivityLog", activityLogSchema);
