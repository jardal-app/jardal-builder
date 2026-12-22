import { Router } from 'express';
import UserController from './UserController.js';
import loginLimit from './loginLimit.js';

const routes = Router();
const controller = new UserController();

routes.post('/list', controller.list);
routes.post('/read', controller.read);
routes.get('/me', controller.getProfile);
routes.get('/logout', controller.logout);

routes.post('/create', controller.create);
routes.post('/all_permissions/:id', controller.getAllPermissions);
routes.post('/login', loginLimit, controller.login);
routes.post('/refreshToken', controller.refreshToken);

routes.put('/update/update_profile', controller.updateProfile);
routes.put('/update/:id', controller.update);

routes.delete('/delete/:id', controller.delete);

export default routes;
