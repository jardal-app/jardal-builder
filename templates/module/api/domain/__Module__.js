import { toEntity } from '../../../utils/index.js';
import UserEntity from '../../user/domain/User.js';
/*@slot:imports*/

export default class __Module__ {
  constructor(data = {}) {
    this._id = data._id ?? null;
    /*@slot:fields*/
    this.last_user = toEntity(data.last_user, UserEntity);
    this.createdAt = data.createdAt ?? null;
    this.updatedAt = data.updatedAt ?? null;
  }
}
