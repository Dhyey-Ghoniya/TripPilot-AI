import api from './api';

const subscriptionService = {
  getPlans: async () => api.get('/subscriptions/plans'),
  getMe: async () => api.get('/subscriptions/me'),
  requestPlan: async (planCode, note) => api.post('/subscriptions/request', { planCode, note }),
  cancelRequest: async () => api.delete('/subscriptions/request'),
};

export default subscriptionService;
