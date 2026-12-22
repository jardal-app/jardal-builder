import { buildSearch } from '../../../utils/search.js';
import UserModel from '../../user/infraestructure/UserModel.js';
/*@slot:imports*/

export async function search__Module__(params) {
  return buildSearch(params, {
    /*@slot:fields*/
    last_user: { kind: 'ref', model: UserModel, field: 'name' },
    createdAt: 'date',
    updatedAt: 'date'
  });
}
