import { Schema, model, Document, Types } from "mongoose";

interface ITimeBlock {
  startTime: string;
  endTime: string;
  activity: string;
}

export interface IDailyPlan extends Document {
  date: Date;
  schedule: ITimeBlock[];
  aiSuggestion: string;
  user: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const dailyPlanSchema = new Schema<IDailyPlan>(
  {
    date: {
      type: Date,
      required: true,
    },

    schedule: [
      {
        startTime: String,
        endTime: String,
        activity: String,
      },
    ],

    aiSuggestion: {
      type: String,
      default: "",
    },

    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default model<IDailyPlan>("DailyPlan", dailyPlanSchema);