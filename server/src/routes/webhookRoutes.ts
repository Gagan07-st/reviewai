
import express, { Request, Response } from "express";
import webhooks from "../webhooks/githubWebhook.js";
import logger from "../config/logger.js";

import {
  claimWebhookDelivery,
  completeWebhookDelivery,
  releaseWebhookDelivery,
} from "../services/webhookDeliveryService.js";

const router = express.Router();

router.post(
  "/github",
  express.raw({ type: "application/json" }),
  async (req: Request, res: Response) => {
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

    let claimed = false;

    try {
      const payload = req.body.toString("utf8");

      // Verify signature before storing the delivery ID.
     
// Verify signature before claiming the delivery.
await webhooks.verifyAndReceive({
  id: deliveryId,
  name: event as any,
  signature,
  payload,
});
      // Claim this delivery ID in MongoDB.
      claimed = await claimWebhookDelivery(deliveryId, event);

      if (!claimed) {
        return res.status(200).json({
          success: true,
          message: "Duplicate webhook delivery ignored",
        });
      }

      // Process the verified event.
      await webhooks.verifyAndReceive({
        id: deliveryId,
        name: event as any,
        signature,
        payload,
      });

      await completeWebhookDelivery(deliveryId);

      logger.info(
        { event, deliveryId },
        "GitHub webhook processed successfully"
      );

      return res.status(200).json({
        success: true,
        message: "Webhook received successfully",
      });
    } catch (error) {
      logger.error(
        {
          event,
          deliveryId,
          error: error instanceof Error ? error.message : String(error),
        },
        "Webhook verification or processing failed"
      );

      // Release the claim so GitHub can retry.
      if (claimed) {
        try {
          await releaseWebhookDelivery(deliveryId);
        } catch (releaseError) {
          logger.error(
            { deliveryId, error: releaseError },
            "Failed to release webhook delivery"
          );
        }
      }

      return res.status(500).json({
        success: false,
        message: "Webhook processing failed. Please retry.",
      });
    }
  }
);

export default router;
