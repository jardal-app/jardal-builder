import { buildSearch } from '../../../utils/search.js';
import User from '../infraestructure/UserModel.js';
import Group from '../../group/model.js';
import Permission from '../../permission/model.js';

export async function searchUser(params) {
  return buildSearch(params, {
    name: 'text',
    username: 'text',
    email: 'text',
    document_number: 'text',
    document_type: 'text',
    phone: 'text',
    birth_date: 'date',
    groups: { kind: 'ref', model: Group, field: 'name' },
    permissions: { kind: 'ref', model: Permission, field: 'name' },
    is_active: 'boolean',
    is_admin: 'boolean',
    last_user: { kind: 'ref', model: User, field: 'name' },
    last_login: 'date',
    createdAt: 'date',
    updatedAt: 'date'
  });
}
