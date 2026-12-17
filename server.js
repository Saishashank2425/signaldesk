import mongoose from "mongoose";
import { app } from "./app.js";

try {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/signaldesk";
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  app.listen(4100, "127.0.0.1", () => console.log("Open http://127.0.0.1:4100"));
} catch {
  console.error("Cannot connect to MongoDB. Check the server and MONGODB_URI.");
  process.exitCode = 1;
}
