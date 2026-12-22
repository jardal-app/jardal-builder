import { Router } from 'express';
import { authRequired, badRequest, getAll, getDocument } from '../../utils/index.js';
import { buildSearch } from '../../utils/search.js';
import User from '../user/infraestructure/UserModel.js';
import Permission from '../permission/model.js';
import Group from './model.js';

const routes = Router();

const searchGroup = params =>
  buildSearch(params, {
    name: 'text',
    permissions: { kind: 'ref', model: Permission, field: 'name' },
    last_user: { kind: 'ref', model: User, field: 'name' },
    createdAt: 'date',
    updatedAt: 'date'
  });

const groupData = input => ({ name: input?.name, permissions: input?.permissions });

routes.post('/list', async (req, res) => {
  if (!authRequired(req, res, ['read_group'])) return;
  if (req.body.query.search) {
    req.body.query.find = { ...req.body.query.find, ...await searchGroup(req.body.query.search) };
  }
  const result = await getAll(Group, req, res);
  if (result) res.json(result);
});

routes.post('/read', async (req, res) => {
  if (!authRequired(req, res, ['read_group'])) return;
  const group = await getDocument(Group, req, res);
  if (group) res.json(group);
});

// Changing what a group can do changes what its members can do: administrators only.
routes.post('/create', async (req, res) => {
  if (!authRequired(req, res, ['create_group'], true)) return;
  try {
    res.json(await new Group({ ...groupData(req.body.data), last_user: req.currentUser.id }).save());
  } catch (error) {
    badRequest(res, error);
  }
});

routes.put('/update/:id', async (req, res) => {
  if (!authRequired(req, res, ['update_group'], true)) return;
  try {
    const group = await Group.findByIdAndUpdate(
      req.params.id,
      { $set: { ...groupData(req.body.data), last_user: req.currentUser.id } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!group) return res.status(404).json({ message: '__T_notFound__' });
    res.json(group);
  } catch (error) {
    badRequest(res, error);
  }
});

routes.delete('/delete/:id', async (req, res) => {
  if (!authRequired(req, res, ['delete_group'], true)) return;
  try {
    await Group.findByIdAndDelete(req.params.id);
    await User.updateMany({}, { $pull: { groups: req.params.id } });
    res.json({ message: 'OK' });
  } catch (error) {
    badRequest(res, error);
  }
});

export default routes;
