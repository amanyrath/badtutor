import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

// Tutors
export const getTutors = () => api.get('/tutors');
export const getTutor = (id: number) => api.get(`/tutors/${id}`);
export const getTutorDashboard = (id: number) => api.get(`/tutors/${id}/dashboard`);
export const getTutorsAtRisk = () => api.get('/tutors/at-risk');
export const createTutor = (data: any) => api.post('/tutors', data);

// Sessions
export const createSession = (data: any) => api.post('/sessions', data);
export const updateSession = (id: number, data: any) => api.put(`/sessions/${id}`, data);
export const getSession = (id: number) => api.get(`/sessions/${id}`);
export const processSession = (id: number) => api.post(`/sessions/${id}/process`);
export const bulkCreateSessions = (sessions: any[]) => api.post('/sessions/bulk', { sessions });

// Analytics
export const getOverviewAnalytics = () => api.get('/analytics/overview');
export const getPerformanceTrends = (days: number = 30) =>
  api.get(`/analytics/performance-trends?days=${days}`);
export const getRetentionMetrics = () => api.get('/analytics/retention');
export const getChurnRiskDistribution = () => api.get('/analytics/churn-risk');

// Coaching
export const getCoachingOpportunities = (params?: any) =>
  api.get('/coaching-opportunities', { params });
export const getCoachingOpportunity = (id: number) =>
  api.get(`/coaching-opportunities/${id}`);
export const updateCoachingOpportunity = (id: number, data: any) =>
  api.put(`/coaching-opportunities/${id}`, data);
export const getCoachingStats = () => api.get('/coaching-opportunities/stats');
export const createIntervention = (data: any) => api.post('/interventions', data);

export default api;
