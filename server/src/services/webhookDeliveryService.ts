
import WebhookDelivery from "../models/WebhookDelivery.js";

import logger from "../config/logger.js";

export const claimWebhookDelivery = async (
  deliveryId: string,
  event: string
): Promise<boolean> => {
  try {
    await WebhookDelivery.create({
      deliveryId,
      event,
      status: "processing",
    });

    logger.info(
      { deliveryId, event },
      "Webhook delivery claimed"
    );

    return true;
  } catch (error) {
    // MongoDB duplicate-key error
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      logger.info(
        { deliveryId, event },
        "Duplicate webhook delivery ignored"
      );

      return false;
    }

    logger.error(
      { deliveryId, event, error },
      "Failed to claim webhook delivery"
    );

    throw error;
  }
};

export const completeWebhookDelivery = async (
  deliveryId: string
): Promise<void> => {
  await WebhookDelivery.updateOne(
    { deliveryId },
    { $set: { status: "completed" } }
  );
  
};
export const releaseWebhookDelivery = async (
  deliveryId: string
): Promise<void> => {
  await WebhookDelivery.deleteOne({ deliveryId });

  logger.warn(
    { deliveryId },
    "Failed webhook delivery released for retry"
  );
};
