import mongoose from "mongoose";

const dbconnect = async () => {
  try {
    const mongoUri = process.env.MONGO_URI ?? process.env.MONGODB_URI;

    if (!mongoUri) {
      throw new Error(
        "MongoDB URI is missing. Set MONGO_URI or MONGODB_URI in the .env file."
      );
    }

    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1);
  }
};

export default dbconnect;