import { apiClient, unwrapData, unwrapPaginated } from './apiClient';

export const applicationApi = {
  async apply(payload) {
    const res = await apiClient.post('/applications', payload);
    return unwrapData(res);
  },

  async listApplications(params = {}) {
    const res = await apiClient.get('/applications', { params });
    return unwrapPaginated(res);
  },

  async getApplication(applicationId) {
    const res = await apiClient.get(`/applications/${applicationId}`);
    return unwrapData(res);
  },

  async updateStatus(applicationId, { status, note }) {
    const res = await apiClient.patch(`/applications/${applicationId}/status`, {
      status,
      note,
    });
    return unwrapData(res);
  },

  async withdraw(applicationId, { note } = {}) {
    const res = await apiClient.patch(`/applications/${applicationId}/withdraw`, {
      note,
    });
    return unwrapData(res);
  },

  async getProgress(applicationId) {
    const res = await apiClient.get(`/applications/${applicationId}/progress`);
    return unwrapData(res);
  },
};
