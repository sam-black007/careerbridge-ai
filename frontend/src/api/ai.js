import { apiClient, unwrapData, unwrapPaginated } from './apiClient';

export const aiApi = {
  async analyzeResume(resumeId) {
    const res = await apiClient.post(
      `/ai/resumes/${resumeId}/analyze`,
      {},
      { timeout: 60000 }
    );
    return unwrapData(res);
  },

  async listResumeAnalyses(params = { page: 1, limit: 20 }) {
    const res = await apiClient.get('/ai/resumes/analyses', { params });
    return unwrapPaginated(res);
  },

  async getResumeAnalysis(analysisId) {
    const res = await apiClient.get(`/ai/resumes/analyses/${analysisId}`);
    return unwrapData(res);
  },

  async matchJob(jobId, payload = {}) {
    const res = await apiClient.post(`/ai/jobs/${jobId}/match`, payload, {
      timeout: 60000,
    });
    return unwrapData(res);
  },

  async getRecommendations(params = { page: 1, limit: 20, eligibleOnly: true }) {
    const res = await apiClient.get('/ai/jobs/recommendations', {
      params,
      timeout: 60000,
    });
    return unwrapPaginated(res);
  },

  async analyzeSkillGap(payload) {
    const res = await apiClient.post('/ai/skill-gap', payload, {
      timeout: 60000,
    });
    return unwrapData(res);
  },
};
