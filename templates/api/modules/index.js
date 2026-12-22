import { Router } from 'express';
import user from './user/application/UserRoutes.js';
import group from './group/index.js';
import permission from './permission/index.js';
import notification from './notification/index.js';
import files from './files/index.js';
import moduleRoutes from './index.generated.js';

// Routes written by hand go here; generated modules live in index.generated.js.
const routes = Router();

routes.use('/user', user);
routes.use('/group', group);
routes.use('/permission', permission);
routes.use('/notification', notification);
routes.use('/files', files);
routes.use('/', moduleRoutes);

export default routes;
