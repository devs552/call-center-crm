import connectToDatabase from "@/lib/mongodb";
import Task from "@/models/Task";
import mongoose from "mongoose";

export default async function handler(req, res) {
  await connectToDatabase();

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const { taskIds, userId, updateCreation } = req.body;

    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({ message: "taskIds must be a non-empty array" });
    }

    const isUnassign = userId === null || userId === "" || userId === undefined;
    const objectTaskIds = taskIds.map((id) => new mongoose.Types.ObjectId(id));

    if (!isUnassign) {
      const objectUserId = new mongoose.Types.ObjectId(userId);

      // 1) set assignedTo and optionally update creation time
      const setPayload = { assignedTo: objectUserId };
      if (updateCreation) {
        setPayload.taskCreationTime = new Date();
      }

      const updateResult1 = await Task.updateMany(
        { _id: { $in: objectTaskIds } },
        { $set: setPayload }
      );

      // 2) ensure status becomes in-progress for tasks not already completed/cancelled
      const updateResult2 = await Task.updateMany(
        { _id: { $in: objectTaskIds }, status: { $nin: ["completed", "cancelled", "canceled"] } },
        { $set: { status: "in-progress" } }
      );

      return res.status(200).json({
        message: "Tasks assigned successfully",
        matched: updateResult1.matchedCount,
        modified: updateResult1.modifiedCount + updateResult2.modifiedCount,
      });
    } else {
      // unassign: set assignedTo to null and set status to in-active if it's not completed/cancelled
      const updateResult = await Task.updateMany(
        { _id: { $in: objectTaskIds } },
        { $set: { assignedTo: null } }
      );

      await Task.updateMany(
        { _id: { $in: objectTaskIds }, status: { $nin: ["completed", "cancelled", "canceled"] } },
        { $set: { status: "in-active" } }
      );

      return res.status(200).json({
        message: "Tasks unassigned successfully",
        matched: updateResult.matchedCount,
        modified: updateResult.modifiedCount,
      });
    }
  } catch (error) {
    console.error("Error assigning tasks:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
}