import { authRequired, badRequest, getAll, getDocument, mapper } from '../../../utils/index.js';
import Repository from '../infraestructure/__Module__Repository.js';
import Entity from '../domain/__Module__.js';
import { search__Module__ } from '../domain/__Module__Service.js';
/*@slot:imports*/

export default class __Module__Controller {
  async list(req, res) {
    if (!authRequired(req, res, ['read___module__'])) return;
    if (req.body.query.search) {
      req.body.query.find = { ...req.body.query.find, ...await search__Module__(req.body.query.search) };
    }
    const result = await getAll(Repository, req, res);
    if (result) res.json({ list: result.list.map(d => mapper(d, Entity)), count: result.count });
  }

  async read(req, res) {
    if (!authRequired(req, res, ['read___module__'])) return;
    const document = await getDocument(Repository, req, res);
    if (document) res.json(mapper(document, Entity));
  }

  async create(req, res) {
    if (!authRequired(req, res, ['create___module__'])) return;
    try {
      const data = { ...req.body.data, last_user: req.currentUser.id };
      /*@slot:beforeCreate*/
      const document = await new Repository(data).save();
      res.json(mapper(document, Entity));
    } catch (error) {
      badRequest(res, error);
    }
  }

  async update(req, res) {
    if (!authRequired(req, res, ['update___module__'])) return;
    try {
      const data = { ...req.body.data, last_user: req.currentUser.id };
      /*@slot:beforeUpdate*/
      const document = await Repository.findByIdAndUpdate(
        req.params.id,
        { $set: data },
        { returnDocument: 'after', runValidators: true }
      );
      if (!document) return res.status(404).json({ message: '__T_notFound__' });
      res.json(mapper(document, Entity));
    } catch (error) {
      badRequest(res, error);
    }
  }

  async delete(req, res) {
    if (!authRequired(req, res, ['delete___module__'])) return;
    try {
      const document = await Repository.findByIdAndDelete(req.params.id);
      if (!document) return res.status(404).json({ message: '__T_notFound__' });
      /*@slot:afterDelete*/
      res.json({ message: 'OK' });
    } catch (error) {
      badRequest(res, error);
    }
  }
}
