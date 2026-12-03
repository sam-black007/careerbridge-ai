import { apiClient, unwrapData, unwrapPaginated } from './apiClient';

export const adminApi = {
  async getOverview() {
    const res = await apiClient.get('/admin/overview');
    return unwrapData(res);
  },

  async listUsers(params = {}) {
    const res = await apiClient.get('/admin/users', { params });
    return unwrapPaginated(res);
  },

  async updateUserStatus(userId, payload) {
    const res = await apiClient.patch(`/admin/users/${userId}/status`, payload);
    return unwrapData(res);
  },

  async listJobs(params = {}) {
    const res = await apiClient.get('/admin/jobs', { params });
    return unwrapPaginated(res);
  },

  async moderateJob(jobId, payload) {
    const res = await apiClient.patch(`/admin/jobs/${jobId}/moderate`, payload);
    return unwrapData(res);
  },

  async listApplications(params = {}) {
    const res = await apiClient.get('/admin/applications', { params });
    return unwrapPaginated(res);
  },

  async getPlacementAnalytics(params = {}) {
    const res = await apiClient.get('/admin/analytics/placements', { params });
    return unwrapData(res);
  },
};
