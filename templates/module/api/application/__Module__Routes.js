import { Router } from 'express';
import __Module__Controller from './__Module__Controller.js';

const routes = Router();
const controller = new __Module__Controller();

routes.post('/list', controller.list);
routes.post('/read', controller.read);
routes.post('/create', controller.create);
routes.put('/update/:id', controller.update);
routes.delete('/delete/:id', controller.delete);

export default routes;
