import http from 'node:http';
import { describe, expect, it } from 'vitest';
import { ROLES } from '../../../shared/constants.js';
import { app } from '../../src/app.js';
import { Resume } from '../../src/models/Resume.model.js';
import { api, buildValidPdfBuffer, createTestUser } from '../setup.js';

describe('Resume PDF Upload Security & Lifecycle (Multer 2.5.0)', () => {
  it('1 & 9. uploads a valid text-selectable PDF, supports versioning/primary, list/get/delete', async () => {
    const { user, token: studentToken } = await createTestUser({ role: ROLES.STUDENT });
    const pdfBuffer = buildValidPdfBuffer();

    const uploadRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('file', pdfBuffer, { filename: 'my_resume.pdf', contentType: 'application/pdf' });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.parseStatus).toBe('extracted');
    expect(uploadRes.body.data.resume.isPrimary).toBe(true);
    expect(uploadRes.body.data.resume.version).toBe(1);
    const resumeId = uploadRes.body.data.resume._id;

    // Second upload increments version and promotes primary when setAsPrimary=true
    const uploadRes2 = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .field('setAsPrimary', 'true')
      .attach('file', pdfBuffer, { filename: 'my_resume_v2.pdf', contentType: 'application/pdf' });
    expect(uploadRes2.status).toBe(201);
    expect(uploadRes2.body.data.resume.version).toBe(2);
    expect(uploadRes2.body.data.resume.isPrimary).toBe(true);

    const listRes = await api()
      .get('/api/v1/students/resumes')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(2);

    const getRes = await api()
      .get(`/api/v1/students/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(getRes.status).toBe(200);

    const { token: otherStudentToken } = await createTestUser({ role: ROLES.STUDENT });
    const otherGet = await api()
      .get(`/api/v1/students/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${otherStudentToken}`);
    expect(otherGet.status).toBe(403);

    const delRes = await api()
      .delete(`/api/v1/students/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);

    const remaining = await Resume.countDocuments({ studentId: user._id, isDeleted: false });
    expect(remaining).toBe(1);
  });

  it('2 & 3. rejects invalid MIME types and spoofed %PDF- magic-byte signatures', async () => {
    const { user, token: studentToken } = await createTestUser({ role: ROLES.STUDENT });

    // 2. Invalid MIME type
    const txtRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('file', Buffer.from('hello world'), {
        filename: 'resume.txt',
        contentType: 'text/plain',
      });
    expect(txtRes.status).toBe(400);
    expect(txtRes.body.error.code).toBe('INVALID_FILE_TYPE');

    // 3. Spoofed .pdf extension with non-%PDF- magic bytes
    const spoofRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('file', Buffer.from('MZ\x90\x00not-a-real-pdf'), {
        filename: 'malware.pdf',
        contentType: 'application/pdf',
      });
    expect(spoofRes.status).toBe(400);
    expect(spoofRes.body.error.code).toBe('INVALID_FILE_TYPE');

    const count = await Resume.countDocuments({ studentId: user._id });
    expect(count).toBe(0);
  });

  it('4 & 5. rejects files over 5 MB and accepts files at the exact 5 MB boundary', async () => {
    const { token: studentToken } = await createTestUser({ role: ROLES.STUDENT });
    const maxBytes = 5 * 1024 * 1024;

    // 4. Over 5 MB
    const oversized = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(maxBytes + 10)]);
    const bigRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('file', oversized, {
        filename: 'huge.pdf',
        contentType: 'application/pdf',
      });
    expect(bigRes.status).toBe(413);
    expect(bigRes.body.error.code).toBe('FILE_TOO_LARGE');

    // 5. Exactly 5 MB boundary (valid PDF padded with whitespace/comments to 5,242,880 bytes)
    const basePdf = buildValidPdfBuffer('Boundary test resume text with sufficient selectable characters for extraction.');
    const padLen = maxBytes - basePdf.length;
    const exact5MbPdf = Buffer.concat([basePdf, Buffer.alloc(padLen, 0x20)]);
    expect(exact5MbPdf.length).toBe(maxBytes);

    const boundaryRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('file', exact5MbPdf, {
        filename: 'exact_5mb.pdf',
        contentType: 'application/pdf',
      });
    expect(boundaryRes.status).toBe(201);
    expect(boundaryRes.body.data.resume.fileSizeBytes).toBe(maxBytes);
  });

  it('6 & 8. rejects malformed multipart uploads, cleans up state, and allows subsequent valid upload', async () => {
    const { user, token: studentToken } = await createTestUser({ role: ROLES.STUDENT });

    // 6a. Wrong field name
    const wrongFieldRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('wrongField', buildValidPdfBuffer(), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });
    expect(wrongFieldRes.status).toBe(400);

    // 6b. Corrupted/malformed multipart body
    const malformedRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('Content-Type', 'multipart/form-data; boundary=----brokenboundary')
      .send('------brokenboundary\r\nContent-Disposition: form-data; name="file"; filename="bad.pdf"\r\n\r\n%PDF-unterminated');
    expect(malformedRes.status).toBeGreaterThanOrEqual(400);
    expect(malformedRes.status).toBeLessThan(500);

    // 8. Verify no partial DB records persisted and subsequent valid upload succeeds
    expect(await Resume.countDocuments({ studentId: user._id })).toBe(0);

    const recoveryRes = await api()
      .post('/api/v1/students/resume')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('file', buildValidPdfBuffer(), {
        filename: 'recovery.pdf',
        contentType: 'application/pdf',
      });
    expect(recoveryRes.status).toBe(201);
  });

  it('7. handles aborted multipart upload gracefully without leaving DB residue or crashing server', async () => {
    const { user, token: studentToken } = await createTestUser({ role: ROLES.STUDENT });

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();

    try {
      await new Promise((resolve) => {
        const req = http.request({
          hostname: '127.0.0.1',
          port,
          path: '/api/v1/students/resume',
          method: 'POST',
          headers: {
            Authorization: `Bearer ${studentToken}`,
            'Content-Type': 'multipart/form-data; boundary=----abortboundary',
            'Transfer-Encoding': 'chunked',
          },
        });
        req.on('error', () => resolve());
        req.write('------abortboundary\r\nContent-Disposition: form-data; name="file"; filename="abort.pdf"\r\nContent-Type: application/pdf\r\n\r\n%PDF-1.4\n');
        setTimeout(() => {
          req.destroy();
          resolve();
        }, 30);
      });

      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(await Resume.countDocuments({ studentId: user._id })).toBe(0);

      // Server remains healthy
      const healthRes = await api().get('/api/v1/health');
      expect(healthRes.status).toBe(200);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
