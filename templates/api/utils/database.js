import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import mongoose, { Schema, model } from 'mongoose';
import { config } from '../config.js';

const Seq = model('Seq', new Schema({ name: String, value: { type: Number, default: 0 } }));

async function startEmbeddedDatabase() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = path.resolve('.data/mongo');
  await mkdir(dbPath, { recursive: true });
  console.log('Starting embedded MongoDB (the first run downloads it)...');
  const server = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => {
      await mongoose.disconnect();
      await server.stop({ doCleanup: false });
      process.exit(0);
    });
  }
  return server.getUri();
}

export async function connectDB() {
  let uri = process.env.MONGODB_URI;
  if (!uri) {
    if (config.production) throw new Error('MONGODB_URI is required in production');
    uri = await startEmbeddedDatabase();
  }
  await mongoose.connect(uri, { dbName: process.env.DATABASE_NAME || undefined });
  console.log('MongoDB connected');
}

export async function nextSequence(name) {
  const seq = await Seq.findOneAndUpdate(
    { name },
    { $inc: { value: 1 } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
  );
  return seq.value;
}
