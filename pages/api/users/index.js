import jwt from "jsonwebtoken";
import connectToDatabase from "../../../lib/mongodb";
import User from "../../../models/User";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();

  try {
    await connectToDatabase();

    // Fetch all users (exclude passwords)
    const users = await User.find({}, "-password").lean();

    const ONLINE_MS = 5 * 60 * 1000; // 5 minutes
    const enhanced = (users || []).map((u) => {
      const last = u.lastSeen ? new Date(u.lastSeen).getTime() : 0;
      const isOnline = last && Date.now() - last < ONLINE_MS;
      return { ...u, isOnline };
    });

    return res.status(200).json({ users: enhanced });
  } catch (err) {
    console.error("Get users error:", err);
    res.status(500).json({ message: "Server error" });
  }
}
