import { Router } from 'express';
import { authRequired, badRequest, getAll } from '../../utils/index.js';
import Notification from './model.js';

const routes = Router();

routes.get('/me_notification', async (req, res) => {
  if (!authRequired(req, res)) return;
  req.body.query.find = { $or: [{ user: req.currentUser.id }, { isGlobal: true }] };
  req.body.query.sort = { createdAt: -1 };
  const result = await getAll(Notification, req, res);
  if (result) res.json(result);
});

routes.post('/create', async (req, res) => {
  if (!authRequired(req, res, [], true)) return;
  try {
    res.json(await new Notification(req.body.notification).save());
  } catch (error) {
    badRequest(res, error);
  }
});

routes.put('/read/:id', async (req, res) => {
  if (!authRequired(req, res)) return;
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.currentUser.id },
      { isRead: true },
      { returnDocument: 'after' }
    );
    if (!notification) return res.status(404).json({ message: '__T_notFound__' });
    res.json(notification);
  } catch (error) {
    badRequest(res, error);
  }
});

export default routes;
