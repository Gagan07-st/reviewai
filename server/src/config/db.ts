import mongoose, { connect } from "mongoose";
import dns from "dns";

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const connectDB  = async (): Promise<void> => {
  try{
    await mongoose.connect(process.env.MONGODB_URI!);

    console.log("MongoDB connected successfully");
  }
  catch(error){
    console.error("MongoDB connection error:", error);
    process.exit(1);
  }
}
export default connectDB;