import { Schema, model } from 'mongoose';

const schema = new Schema(
  {
    /*@slot:fields*/
    last_user: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

export default model('__Module__', schema);
