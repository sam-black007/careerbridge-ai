import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { PdfExtractionError } from '../utils/errors.js';

const MIN_NON_WHITESPACE_CHARS = 50;
const MAX_EXTRACTED_CHARS = 100000;

export function normalizeExtractedText(rawText = '') {
  return String(rawText)
    // Strip ASCII control characters except newline and tab
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_EXTRACTED_CHARS);
}

export async function extractTextFromPdfBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new PdfExtractionError('Empty PDF buffer provided.');
  }

  let parsed;
  try {
    parsed = await pdfParse(new Uint8Array(buffer));
  } catch {
    throw new PdfExtractionError(
      'Unable to parse PDF file. It may be corrupted or password-protected.'
    );
  }

  const normalized = normalizeExtractedText(parsed?.text || '');
  const nonWhitespaceCount = normalized.replace(/\s+/g, '').length;

  if (nonWhitespaceCount < MIN_NON_WHITESPACE_CHARS) {
    throw new PdfExtractionError(
      'PDF contains insufficient extractable text (minimum 50 non-whitespace characters). Please upload a text-selectable PDF.'
    );
  }

  return normalized;
}
