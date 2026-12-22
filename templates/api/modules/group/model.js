import { Schema, model } from 'mongoose';

const groupSchema = new Schema(
  {
    name: { type: String, required: true, uppercase: true, maxLength: 50 },
    permissions: [{ type: Schema.Types.ObjectId, ref: 'Permission' }],
    last_user: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

export default model('Group', groupSchema);
