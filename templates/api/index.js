import { config } from './config.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import configureMiddleware from './middleware/index.js';
import { connectDB } from './utils/database.js';
import { bootstrap } from './utils/bootstrap.js';
import routes from './modules/index.js';

const app = express();
// Number of reverse proxies in front, so that the login limit sees the real client address.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));
await connectDB();
await bootstrap();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.corsOrigins, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
configureMiddleware(app);

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/', routes);

app.listen(config.port, error => {
  if (error) throw error;
  console.log(`API ready at http://localhost:${config.port}`);
});
