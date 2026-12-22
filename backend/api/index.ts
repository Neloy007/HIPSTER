
import app from "../src/app";
import { connectDatabase } from "../src/config/database";

let isConnected = false;

export default async function handler(req: any, res: any) {
  try {
    if (!isConnected) {
      await connectDatabase();
      isConnected = true;
    }

    return app(req, res);
  } catch (error) {
    console.error("Vercel API error:", error);

    return res.status(500).json({
      success: false,
      message: "Server connection failed",
    });
  }
}
