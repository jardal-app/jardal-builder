import { Schema, model } from 'mongoose';

const options = values => ({ type: String, enum: [...values, null] });

const userSchema = new Schema(
  {
    name: { type: String, uppercase: true, maxLength: 50 },
    document_number: { type: String, maxLength: 20 },
    document_type: {
      ...options(['IDENTITY_CARD', 'PASSPORT', 'FOREIGN_ID', 'DRIVER_LICENSE', 'OTHER']),
      default: 'IDENTITY_CARD'
    },
    birth_date: { type: Date },
    gender: options(['MALE', 'FEMALE', 'OTHER']),
    phone: { type: String, maxLength: 20 },
    nationality: { type: String, maxLength: 50 },
    address: { type: String, maxLength: 255 },
    marital_status: { ...options(['SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED', 'OTHER']), default: 'SINGLE' },
    username: { type: String, required: true, lowercase: true, trim: true, minLength: 4, maxLength: 25, unique: true },
    email: { type: String },
    password: { type: String, required: true, select: false },
    groups: [{ type: Schema.Types.ObjectId, ref: 'Group' }],
    permissions: [{ type: Schema.Types.ObjectId, ref: 'Permission' }],
    is_admin: { type: Boolean, default: false },
    is_active: { type: Boolean, default: true },
    photo_url: [{ type: Schema.Types.Mixed }],
    last_login: { type: Date, default: null },
    last_user: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, json) {
        delete json.password;
        return json;
      }
    },
    methods: {
      async get_all_permissions() {
        const user = await model('User').findById(this._id).populate([
          { path: 'groups', select: 'permissions', populate: { path: 'permissions', select: 'codename' } },
          { path: 'permissions', select: 'codename' }
        ]);
        const granted = [...user.groups.flatMap(group => group.permissions), ...user.permissions];
        return [...new Set(granted.map(permission => permission.codename))];
      }
    }
  }
);

export default model('User', userSchema);
