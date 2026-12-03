import path from 'node:path';
import multer from 'multer';
import { MAX_RESUME_SIZE_BYTES } from '../config/env.js';
import { InvalidFileTypeError, ValidationError } from '../utils/errors.js';

const storage = multer.memoryStorage();

function pdfFileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = ext === '.pdf';

  if (!isPdfMime || !isPdfExt) {
    return cb(new InvalidFileTypeError('Only PDF files (.pdf, application/pdf) are allowed.'));
  }

  return cb(null, true);
}

export const uploadResumeMulter = multer({
  storage,
  limits: {
    fileSize: MAX_RESUME_SIZE_BYTES,
    files: 1,
  },
  fileFilter: pdfFileFilter,
}).single('file');

export function sanitizeFilename(originalName = 'resume.pdf') {
  const base = path.basename(String(originalName).replace(/\0/g, ''));
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 255);
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return 'resume.pdf';
  }
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

export function validatePdfMagicBytes(req, _res, next) {
  if (!req.file) {
    return next(
      new ValidationError('Resume PDF file is required.', [
        { field: 'file', message: 'Missing PDF file' },
      ])
    );
  }

  const header = req.file.buffer?.subarray(0, 5).toString('ascii');
  if (header !== '%PDF-') {
    return next(
      new InvalidFileTypeError('Uploaded file failed %PDF- magic-byte verification.')
    );
  }

  req.file.sanitizedName = sanitizeFilename(req.file.originalname);
  return next();
}
