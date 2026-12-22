import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import multer from 'multer';

const directory = path.resolve(process.env.UPLOADS_DIR || 'uploads');
mkdirSync(directory, { recursive: true });

const FILE_ID = /^[0-9a-f-]{36}-[A-Za-z0-9._-]+$/;
const INLINE = /\.(png|jpe?g|gif|webp|avif|pdf)$/i;

// Multer reads multipart names as latin1.
const originalName = file => Buffer.from(file.originalname, 'latin1').toString('utf8');

const safeName = name => name.normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'file';

export const upload = multer({
  storage: multer.diskStorage({
    destination: directory,
    filename: (req, file, done) => done(null, `${randomUUID()}-${safeName(originalName(file))}`)
  }),
  limits: { fileSize: (Number(process.env.MAX_UPLOAD_MB) || 10) * 1024 * 1024, files: 20 }
}).array('files');

export function describe(file) {
  const base = (process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 4014}`).replace(/\/$/, '');
  return {
    _id: file.filename,
    name: originalName(file),
    type: file.mimetype,
    url: `${base}/files/${file.filename}`
  };
}

export async function remove(id) {
  if (!FILE_ID.test(id)) throw new Error('Invalid file id');
  await unlink(path.join(directory, id)).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
}

export function serve(router) {
  router.use(
    express.static(directory, {
      index: false,
      dotfiles: 'deny',
      setHeaders(res, filePath) {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        if (!INLINE.test(filePath)) res.setHeader('Content-Disposition', 'attachment');
      }
    })
  );
}
