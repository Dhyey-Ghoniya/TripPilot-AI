import api from './api';

const communityService = {
  listStories: async (params = {}) => api.get('/community/journals', { params }),
  getStory: async (id) => api.get(`/community/journals/${id}`),
  toggleLike: async (id) => api.post(`/community/journals/${id}/like`),
  addComment: async (id, text) => api.post(`/community/journals/${id}/comments`, { text }),
  deleteComment: async (id, commentId) => api.delete(`/community/journals/${id}/comments/${commentId}`),
  reportStory: async (id, payload) => api.post(`/community/journals/${id}/report`, payload),
};

export default communityService;
