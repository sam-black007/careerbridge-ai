import { apiClient, unwrapData } from './apiClient';

export const recruiterApi = {
  async getProfile() {
    const res = await apiClient.get('/recruiters/profile');
    return unwrapData(res);
  },

  async updateProfile(payload) {
    const res = await apiClient.put('/recruiters/profile', payload);
    return unwrapData(res);
  },
};
