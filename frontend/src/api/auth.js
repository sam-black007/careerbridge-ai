import { apiClient, unwrapData } from './apiClient';

export const authApi = {
  async register(payload) {
    const res = await apiClient.post('/auth/register', payload);
    return unwrapData(res);
  },

  async login(payload) {
    const res = await apiClient.post('/auth/login', payload);
    return unwrapData(res);
  },

  async logout() {
    const res = await apiClient.post('/auth/logout');
    return unwrapData(res);
  },

  async me() {
    const res = await apiClient.get('/auth/me');
    return unwrapData(res);
  },

  async updatePassword(payload) {
    const res = await apiClient.patch('/auth/password', payload);
    return unwrapData(res);
  },
};
