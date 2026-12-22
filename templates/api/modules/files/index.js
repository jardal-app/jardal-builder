import { Router } from 'express';
import { authRequired } from '../../utils/index.js';
import { storage } from '../../storage/index.js';

const routes = Router();

routes.post('/upload', (req, res) => {
  if (!authRequired(req, res)) return;
  storage.upload(req, res, error => {
    if (error) return res.status(400).json({ message: error.message });
    if (!req.files?.length) return res.status(400).json({ message: '__T_noFiles__' });
    res.json(req.files.map(storage.describe));
  });
});

routes.delete('/delete/:id', async (req, res) => {
  if (!authRequired(req, res)) return;
  try {
    await storage.remove(req.params.id);
    res.json({ message: 'OK' });
  } catch {
    res.status(400).json({ message: '__T_invalidData__' });
  }
});

storage.serve(routes);

export default routes;
