import { Router } from 'express';
import { tutorController } from '../controllers/tutorController';
import { sessionController } from '../controllers/sessionController';
import { analyticsController } from '../controllers/analyticsController';
import { coachingController } from '../controllers/coachingController';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Tutor routes
router.post('/tutors', tutorController.createTutor.bind(tutorController));
router.get('/tutors', tutorController.getAllTutors.bind(tutorController));
router.get('/tutors/at-risk', tutorController.getTutorsAtRisk.bind(tutorController));
router.get('/tutors/:id', tutorController.getTutor.bind(tutorController));
router.get('/tutors/:id/dashboard', tutorController.getTutorDashboard.bind(tutorController));

// Session routes
router.post('/sessions', sessionController.createSession.bind(sessionController));
router.post('/sessions/bulk', sessionController.bulkCreateSessions.bind(sessionController));
router.get('/sessions/:id', sessionController.getSession.bind(sessionController));
router.put('/sessions/:id', sessionController.updateSession.bind(sessionController));
router.post('/sessions/:id/process', sessionController.processSession.bind(sessionController));
router.get('/tutors/:tutorId/sessions', sessionController.getTutorSessions.bind(sessionController));

// Analytics routes
router.get('/analytics/overview', analyticsController.getOverview.bind(analyticsController));
router.get('/analytics/performance-trends', analyticsController.getPerformanceTrends.bind(analyticsController));
router.get('/analytics/retention', analyticsController.getRetentionMetrics.bind(analyticsController));
router.get('/analytics/churn-risk', analyticsController.getChurnRiskDistribution.bind(analyticsController));

// Coaching routes
router.get('/coaching-opportunities', coachingController.getCoachingOpportunities.bind(coachingController));
router.get('/coaching-opportunities/stats', coachingController.getCoachingStats.bind(coachingController));
router.get('/coaching-opportunities/:id', coachingController.getCoachingOpportunity.bind(coachingController));
router.put('/coaching-opportunities/:id', coachingController.updateCoachingOpportunity.bind(coachingController));
router.post('/interventions', coachingController.createIntervention.bind(coachingController));
router.get('/coaching-opportunities/:coachingOpportunityId/interventions', coachingController.getInterventions.bind(coachingController));

export default router;
