import { Router } from 'express';
import { authRequired, getAll, getDocument } from '../../utils/index.js';
import Permission from './model.js';

const routes = Router();

routes.post('/list', async (req, res) => {
  if (!authRequired(req, res, ['read_group'])) return;
  const result = await getAll(Permission, req, res);
  if (result) res.json(result);
});

routes.post('/read', async (req, res) => {
  if (!authRequired(req, res, ['read_group'])) return;
  const permission = await getDocument(Permission, req, res);
  if (permission) res.json(permission);
});

export default routes;
