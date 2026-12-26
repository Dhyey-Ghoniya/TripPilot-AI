import api from './api';

const partnerService = {
  getPublicPartners: async (params = {}) => api.get('/partners', { params }),
  getMe: async () => api.get('/partners/me'),
  apply: async (payload) => api.post('/partners/apply', payload),
  updateMe: async (payload) => api.put('/partners/me', payload),
  getMyListings: async () => api.get('/partners/me/listings'),
  addListing: async (payload) => api.post('/partners/me/listings', payload),
  updateListing: async (id, payload) => api.put(`/partners/me/listings/${id}`, payload),
  deleteListing: async (id) => api.delete(`/partners/me/listings/${id}`),
  requestBooking: async (partnerId, listingId, payload) => api.post(`/partners/${partnerId}/listings/${listingId}/requests`, payload),
  getMyRequests: async () => api.get('/partners/me/requests'),
  getReceivedRequests: async () => api.get('/partners/me/booking-requests'),
  updateBookingRequest: async (requestId, payload) => api.patch(`/partners/me/booking-requests/${requestId}`, payload),
};

export default partnerService;
