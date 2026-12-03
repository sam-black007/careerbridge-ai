import { apiClient, unwrapData, unwrapPaginated } from './apiClient';

export const studentApi = {
  async getProfile() {
    const res = await apiClient.get('/students/profile');
    return unwrapData(res);
  },

  async updateProfile(payload) {
    const res = await apiClient.put('/students/profile', payload);
    return unwrapData(res);
  },

  async uploadResume(file, { setAsPrimary = true } = {}) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('setAsPrimary', String(Boolean(setAsPrimary)));

    const res = await apiClient.post('/students/resume', formData, {
      timeout: 60000,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return unwrapData(res);
  },

  async listResumes(params = { page: 1, limit: 20 }) {
    const res = await apiClient.get('/students/resumes', { params });
    return unwrapPaginated(res);
  },

  async getResume(resumeId) {
    const res = await apiClient.get(`/students/resumes/${resumeId}`);
    return unwrapData(res);
  },

  async deleteResume(resumeId) {
    const res = await apiClient.delete(`/students/resumes/${resumeId}`);
    return unwrapData(res);
  },

  async getStudentById(studentId) {
    const res = await apiClient.get(`/students/${studentId}`);
    return unwrapData(res);
  },
};
