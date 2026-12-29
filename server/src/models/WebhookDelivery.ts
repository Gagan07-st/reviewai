
import mongoose, { Schema, Document } from "mongoose";

export interface IWebhookDelivery extends Document {
  deliveryId: string;
  event: string;
  status: "processing" | "completed";
  createdAt: Date;
}

const WebhookDeliverySchema = new Schema<IWebhookDelivery>(
  {
    deliveryId: {
      type: String,
      required: true,
      unique: true,
    },
    event: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["processing", "completed"],
      default: "processing",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

WebhookDeliverySchema.index(
  { deliveryId: 1 },
  { unique: true }
);

const WebhookDelivery = mongoose.model<IWebhookDelivery>(
  "WebhookDelivery",
  WebhookDeliverySchema
);

export default WebhookDelivery;
