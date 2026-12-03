import { apiClient, unwrapData, unwrapPaginated } from './apiClient';

export const notificationApi = {
  async list(params = { page: 1, limit: 20, unreadOnly: false }) {
    const res = await apiClient.get('/notifications', { params });
    return unwrapPaginated(res);
  },

  async markRead(notificationId) {
    const res = await apiClient.patch(`/notifications/${notificationId}/read`);
    return unwrapData(res);
  },

  async markAllRead() {
    const res = await apiClient.patch('/notifications/read-all');
    return unwrapData(res);
  },
};
