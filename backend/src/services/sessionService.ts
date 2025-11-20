import { query } from '../db/connection';
import { Session, PerformanceEvaluation, CoachingOpportunity } from '../types';
import { aiService } from './aiService';
import { tutorMetricsService } from './tutorMetricsService';

export class SessionService {
  /**
   * Create a new session
   */
  async createSession(sessionData: Partial<Session>): Promise<Session> {
    const result = await query(
      `INSERT INTO sessions (
        external_id, tutor_id, student_id, scheduled_at,
        actual_start_time, actual_end_time, duration_minutes,
        status, is_first_session, rating, student_feedback,
        tutor_notes, subject
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *`,
      [
        sessionData.external_id,
        sessionData.tutor_id,
        sessionData.student_id,
        sessionData.scheduled_at,
        sessionData.actual_start_time,
        sessionData.actual_end_time,
        sessionData.duration_minutes,
        sessionData.status,
        sessionData.is_first_session || false,
        sessionData.rating,
        sessionData.student_feedback,
        sessionData.tutor_notes,
        sessionData.subject,
      ]
    );

    return result.rows[0];
  }

  /**
   * Process a completed session - perform AI analysis and detect issues
   */
  async processCompletedSession(sessionId: number): Promise<void> {
    // Get session details
    const sessionResult = await query(
      'SELECT * FROM sessions WHERE id = $1',
      [sessionId]
    );

    if (sessionResult.rows.length === 0) {
      throw new Error(`Session ${sessionId} not found`);
    }

    const session: Session = sessionResult.rows[0];

    // Get tutor metrics
    const metrics = await tutorMetricsService.getTutorMetrics(session.tutor_id);

    // Perform AI analysis
    const analysis = await aiService.analyzeSession(session, metrics);

    // Save performance evaluation
    await this.savePerformanceEvaluation(session, analysis);

    // Update tutor metrics
    await tutorMetricsService.updateMetricsForSession(session);

    // Detect and create coaching opportunities
    await this.detectCoachingOpportunities(session, analysis, metrics);

    // Check if tutor needs churn risk assessment
    await this.assessChurnRisk(session.tutor_id);
  }

  /**
   * Save performance evaluation
   */
  private async savePerformanceEvaluation(
    session: Session,
    analysis: any
  ): Promise<PerformanceEvaluation> {
    const result = await query(
      `INSERT INTO performance_evaluations (
        session_id, tutor_id, overall_score, punctuality_score,
        engagement_score, content_quality_score, communication_score,
        ai_analysis, strengths, areas_for_improvement
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        session.id,
        session.tutor_id,
        analysis.overall_score,
        analysis.punctuality_score,
        analysis.engagement_score,
        analysis.content_quality_score,
        analysis.communication_score,
        analysis.analysis,
        analysis.strengths,
        analysis.areas_for_improvement,
      ]
    );

    return result.rows[0];
  }

  /**
   * Detect coaching opportunities based on session analysis
   */
  private async detectCoachingOpportunities(
    session: Session,
    analysis: any,
    metrics: any
  ): Promise<void> {
    const opportunities: Array<{
      type: string;
      severity: 'low' | 'medium' | 'high' | 'critical';
      context: any;
    }> = [];

    // Check for poor first session (24% of churners fail here)
    if (session.is_first_session && analysis.overall_score < 3.5) {
      opportunities.push({
        type: 'poor_first_session',
        severity: 'critical',
        context: {
          score: analysis.overall_score,
          rating: session.rating,
          feedback: session.student_feedback,
        },
      });
    }

    // Check for low ratings
    if (session.rating && session.rating <= 2) {
      opportunities.push({
        type: 'low_rating',
        severity: 'high',
        context: {
          rating: session.rating,
          feedback: session.student_feedback,
        },
      });
    }

    // Check for no-show
    if (session.status === 'no_show') {
      opportunities.push({
        type: 'no_show',
        severity: metrics.no_show_count >= 2 ? 'critical' : 'high',
        context: {
          total_no_shows: metrics.no_show_count + 1,
          no_show_rate: metrics.no_show_rate,
        },
      });
    }

    // Check for high reschedule rate (98.2% are tutor-initiated)
    if (metrics.reschedule_rate > 0.3) {
      opportunities.push({
        type: 'high_reschedule_rate',
        severity: 'high',
        context: {
          reschedule_rate: metrics.reschedule_rate,
          reschedule_count: metrics.reschedule_count,
        },
      });
    }

    // Check for punctuality issues
    if (analysis.punctuality_score < 3.0) {
      opportunities.push({
        type: 'punctuality_issue',
        severity: 'medium',
        context: {
          punctuality_score: analysis.punctuality_score,
        },
      });
    }

    // Create coaching opportunities
    for (const opp of opportunities) {
      await this.createCoachingOpportunity(session, opp);
    }
  }

  /**
   * Create a coaching opportunity
   */
  private async createCoachingOpportunity(
    session: Session,
    opportunity: { type: string; severity: string; context: any }
  ): Promise<void> {
    const recommendation = await aiService.generateCoachingRecommendations(
      session.tutor_id,
      opportunity.type,
      opportunity.context
    );

    await query(
      `INSERT INTO coaching_opportunities (
        tutor_id, session_id, opportunity_type, severity,
        description, recommended_action, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        session.tutor_id,
        session.id,
        opportunity.type,
        recommendation.severity,
        recommendation.description,
        recommendation.recommended_action,
        'open',
      ]
    );
  }

  /**
   * Assess churn risk for a tutor
   */
  private async assessChurnRisk(tutorId: number): Promise<void> {
    const tutorResult = await query('SELECT * FROM tutors WHERE id = $1', [tutorId]);
    const metricsResult = await query('SELECT * FROM tutor_metrics WHERE tutor_id = $1', [tutorId]);
    const recentSessionsResult = await query(
      'SELECT * FROM sessions WHERE tutor_id = $1 ORDER BY scheduled_at DESC LIMIT 10',
      [tutorId]
    );

    if (tutorResult.rows.length === 0 || metricsResult.rows.length === 0) {
      return;
    }

    const tutor = tutorResult.rows[0];
    const metrics = metricsResult.rows[0];
    const recentSessions = recentSessionsResult.rows;

    // Only assess if tutor has enough history
    if (metrics.total_sessions < 3) {
      return;
    }

    const churnAnalysis = await aiService.predictChurnRisk(tutor, metrics, recentSessions);

    // Deactivate old predictions
    await query(
      'UPDATE churn_predictions SET is_active = false WHERE tutor_id = $1 AND is_active = true',
      [tutorId]
    );

    // Create new prediction
    const predictedChurnDate = churnAnalysis.predicted_days_until_churn
      ? new Date(Date.now() + churnAnalysis.predicted_days_until_churn * 24 * 60 * 60 * 1000)
      : null;

    await query(
      `INSERT INTO churn_predictions (
        tutor_id, risk_score, risk_level, contributing_factors,
        predicted_churn_date, confidence_level, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, true)`,
      [
        tutorId,
        churnAnalysis.risk_score,
        churnAnalysis.risk_level,
        JSON.stringify(churnAnalysis.contributing_factors),
        predictedChurnDate,
        churnAnalysis.confidence,
      ]
    );

    // Create coaching opportunity if high risk
    if (churnAnalysis.risk_level === 'high' || churnAnalysis.risk_level === 'critical') {
      await query(
        `INSERT INTO coaching_opportunities (
          tutor_id, opportunity_type, severity, description, recommended_action, status
        ) VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          tutorId,
          'high_churn_risk',
          churnAnalysis.risk_level === 'critical' ? 'critical' : 'high',
          `Tutor shows ${churnAnalysis.risk_level} churn risk with score ${(churnAnalysis.risk_score * 100).toFixed(0)}%. Contributing factors: ${churnAnalysis.contributing_factors.map(f => f.factor).join(', ')}`,
          churnAnalysis.recommendations.join('; '),
          'open',
        ]
      );
    }
  }

  /**
   * Get session by ID
   */
  async getSession(sessionId: number): Promise<Session | null> {
    const result = await query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
    return result.rows[0] || null;
  }

  /**
   * Get sessions for a tutor
   */
  async getTutorSessions(tutorId: number, limit: number = 50): Promise<Session[]> {
    const result = await query(
      'SELECT * FROM sessions WHERE tutor_id = $1 ORDER BY scheduled_at DESC LIMIT $2',
      [tutorId, limit]
    );
    return result.rows;
  }
}

export const sessionService = new SessionService();
