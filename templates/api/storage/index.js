import * as local from './local.js';

// A driver exports upload (middleware), describe(file), remove(id) and serve(router).
// Add s3, r2 or gcs next to local.js and register it here.
const drivers = { local };

const name = process.env.STORAGE_DRIVER || 'local';
if (!drivers[name]) throw new Error(`Unknown STORAGE_DRIVER "${name}". Available: ${Object.keys(drivers).join(', ')}`);

export const storage = drivers[name];

export async function deleteFiles(files) {
  for (const file of [files].flat()) {
    if (!file?._id) continue;
    await storage.remove(file._id).catch(error => console.error('Could not delete file', file._id, error));
  }
}
