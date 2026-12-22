import { toEntity } from '../../../utils/index.js';

const FIELDS = [
  'name', 'document_number', 'document_type', 'birth_date', 'gender', 'phone', 'nationality',
  'address', 'marital_status', 'username', 'email', 'is_admin', 'is_active', 'last_login',
  'createdAt', 'updatedAt'
];

export default class User {
  constructor(data = {}) {
    this._id = data._id ?? null;
    for (const field of FIELDS) this[field] = data[field] ?? null;
    this.groups = data.groups ?? [];
    this.permissions = data.permissions ?? [];
    this.photo_url = data.photo_url ?? [];
    this.last_user = toEntity(data.last_user, User);
  }
}
