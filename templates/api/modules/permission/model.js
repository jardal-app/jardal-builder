import { Schema, model } from 'mongoose';

const permissionSchema = new Schema(
  { name: { type: String }, codename: { type: String, unique: true }, number: { type: Number } },
  { timestamps: true }
);

export default model('Permission', permissionSchema);
