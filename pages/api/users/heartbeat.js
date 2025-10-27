import connectToDatabase from "../../../lib/mongodb";
import User from "../../../models/User";
import mongoose from "mongoose";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  try {
    const { userId } = req.body;
    console.log("heartbeat received userId:", userId);
    if (!userId) return res.status(400).json({ message: "userId required" });

    await connectToDatabase();

    let updated = null;

    // Try update by ObjectId if valid
    try {
      if (mongoose.Types.ObjectId.isValid(String(userId))) {
        updated = await User.findByIdAndUpdate(String(userId), { lastSeen: new Date() }, { new: true });
        console.log("heartbeat: tried findByIdAndUpdate, found:", !!updated);
      }
    } catch (e) {
      console.warn("heartbeat: findByIdAndUpdate error (ignored):", e.message || e);
      updated = null;
    }

    // Fallback: try other identifiers (id, email)
    if (!updated) {
      const filter = { $or: [{ id: userId }, { email: String(userId) }] };
      console.log("heartbeat: fallback filter:", JSON.stringify(filter));
      updated = await User.findOneAndUpdate(filter, { lastSeen: new Date() }, { new: true });
      console.log("heartbeat: fallback updated:", !!updated, updated ? updated._id : null);
    }

    if (!updated) {
      console.warn("heartbeat: user not found for:", userId);
      // return 200 so clients don't treat it as failure; include note for debugging
      return res.status(200).json({ message: "ok", note: "user not found" });
    }

    return res.status(200).json({ message: "ok", userId: updated._id });
  } catch (err) {
    console.error("Heartbeat error:", err);
    return res.status(500).json({ message: "Server error" });
  }
}