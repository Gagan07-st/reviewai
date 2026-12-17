
import express, { Request, Response } from "express";
import webhooks from "../webhooks/githubWebhook.js";

const router = express.Router();

router.post(
  "/github",
  express.raw({ type: "application/json" }),
  async (req: Request, res: Response) => {
    try {
      const signature = req.headers["x-hub-signature-256"];
      const event = req.headers["x-github-event"];
      const deliveryId = req.headers["x-github-delivery"];

      if (
        typeof signature !== "string" ||
        typeof event !== "string" ||
        typeof deliveryId !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Missing GitHub webhook headers",
        });
      }

      if (!Buffer.isBuffer(req.body)) {
        return res.status(400).json({
          success: false,
          message: "Invalid webhook body",
        });
      }

      await webhooks.verifyAndReceive({
        id: deliveryId,
        name: event as any,
        signature,
        payload: req.body.toString("utf8"),
      });

      return res.status(200).json({
        success: true,
        message: "Webhook received successfully",
      });
    } catch (error) {
      console.error("Webhook verification/processing failed:", error);

      return res.status(401).json({
        success: false,
        message: "Webhook verification or processing failed",
      });
    }
  }
);

export default router;
