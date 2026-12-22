import originGuard from './origin.js';
import authMiddleware from './authentication.js';
import queryMiddleware from './query.js';

export default function configureMiddleware(app) {
  app.use(originGuard);
  app.use(authMiddleware);
  app.use(queryMiddleware);
}
