import { apiClient, unwrapData, unwrapPaginated } from './apiClient';

export const jobApi = {
  async createJob(payload) {
    const res = await apiClient.post('/jobs', payload);
    return unwrapData(res);
  },

  async listJobs(params = {}) {
    const res = await apiClient.get('/jobs', { params });
    return unwrapPaginated(res);
  },

  async getJob(jobId) {
    const res = await apiClient.get(`/jobs/${jobId}`);
    return unwrapData(res);
  },

  async updateJob(jobId, payload) {
    const res = await apiClient.put(`/jobs/${jobId}`, payload);
    return unwrapData(res);
  },

  async updateJobStatus(jobId, status) {
    const res = await apiClient.patch(`/jobs/${jobId}/status`, { status });
    return unwrapData(res);
  },

  async deleteJob(jobId) {
    const res = await apiClient.delete(`/jobs/${jobId}`);
    return unwrapData(res);
  },
};
