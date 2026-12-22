import { Schema, model } from 'mongoose';

const notificationSchema = new Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    isRead: { type: Boolean, default: false },
    isGlobal: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export default model('Notification', notificationSchema);
