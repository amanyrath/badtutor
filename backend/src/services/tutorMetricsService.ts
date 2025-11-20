import { query } from '../db/connection';
import { Session, TutorMetrics } from '../types';

export class TutorMetricsService {
  /**
   * Get or create tutor metrics
   */
  async getTutorMetrics(tutorId: number): Promise<TutorMetrics> {
    const result = await query(
      'SELECT * FROM tutor_metrics WHERE tutor_id = $1',
      [tutorId]
    );

    if (result.rows.length > 0) {
      return result.rows[0];
    }

    // Create initial metrics
    const createResult = await query(
      `INSERT INTO tutor_metrics (tutor_id) VALUES ($1) RETURNING *`,
      [tutorId]
    );

    return createResult.rows[0];
  }

  /**
   * Update metrics after a session
   */
  async updateMetricsForSession(session: Session): Promise<void> {
    // Recalculate all metrics from scratch for accuracy
    const stats = await this.calculateTutorStats(session.tutor_id);

    await query(
      `UPDATE tutor_metrics SET
        total_sessions = $1,
        completed_sessions = $2,
        cancelled_sessions = $3,
        no_show_count = $4,
        reschedule_count = $5,
        average_rating = $6,
        average_performance_score = $7,
        first_session_count = $8,
        poor_first_session_count = $9,
        reschedule_rate = $10,
        no_show_rate = $11,
        last_session_date = $12,
        last_calculated_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE tutor_id = $13`,
      [
        stats.total_sessions,
        stats.completed_sessions,
        stats.cancelled_sessions,
        stats.no_show_count,
        stats.reschedule_count,
        stats.average_rating,
        stats.average_performance_score,
        stats.first_session_count,
        stats.poor_first_session_count,
        stats.reschedule_rate,
        stats.no_show_rate,
        stats.last_session_date,
        session.tutor_id,
      ]
    );
  }

  /**
   * Calculate tutor statistics from sessions
   */
  private async calculateTutorStats(tutorId: number): Promise<any> {
    // Get all sessions
    const sessionsResult = await query(
      'SELECT * FROM sessions WHERE tutor_id = $1',
      [tutorId]
    );

    const sessions = sessionsResult.rows;

    // Get performance evaluations
    const performanceResult = await query(
      `SELECT AVG(overall_score) as avg_score
       FROM performance_evaluations
       WHERE tutor_id = $1`,
      [tutorId]
    );

    const totalSessions = sessions.length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const cancelledSessions = sessions.filter(s => s.status === 'cancelled').length;
    const noShowCount = sessions.filter(s => s.status === 'no_show').length;
    const rescheduleCount = sessions.filter(s => s.status === 'rescheduled').length;

    const firstSessions = sessions.filter(s => s.is_first_session);
    const firstSessionCount = firstSessions.length;

    // Calculate average rating from completed sessions with ratings
    const sessionsWithRatings = sessions.filter(s => s.rating != null);
    const averageRating = sessionsWithRatings.length > 0
      ? sessionsWithRatings.reduce((sum, s) => sum + (s.rating || 0), 0) / sessionsWithRatings.length
      : null;

    // Poor first sessions (rating < 3 or overall_score < 3.5)
    const poorFirstSessionCount = await this.countPoorFirstSessions(tutorId);

    // Calculate rates
    const rescheduleRate = totalSessions > 0 ? rescheduleCount / totalSessions : 0;
    const noShowRate = totalSessions > 0 ? noShowCount / totalSessions : 0;

    // Get last session date
    const lastSessionDate = sessions.length > 0
      ? sessions.reduce((latest, s) => {
          const sessionDate = new Date(s.scheduled_at);
          return sessionDate > latest ? sessionDate : latest;
        }, new Date(0))
      : null;

    return {
      total_sessions: totalSessions,
      completed_sessions: completedSessions,
      cancelled_sessions: cancelledSessions,
      no_show_count: noShowCount,
      reschedule_count: rescheduleCount,
      average_rating: averageRating,
      average_performance_score: performanceResult.rows[0]?.avg_score || null,
      first_session_count: firstSessionCount,
      poor_first_session_count: poorFirstSessionCount,
      reschedule_rate: rescheduleRate,
      no_show_rate: noShowRate,
      last_session_date: lastSessionDate,
    };
  }

  /**
   * Count poor first sessions
   */
  private async countPoorFirstSessions(tutorId: number): Promise<number> {
    const result = await query(
      `SELECT COUNT(*) as count
       FROM sessions s
       LEFT JOIN performance_evaluations pe ON pe.session_id = s.id
       WHERE s.tutor_id = $1
         AND s.is_first_session = true
         AND (s.rating < 3 OR pe.overall_score < 3.5)`,
      [tutorId]
    );

    return parseInt(result.rows[0]?.count || '0', 10);
  }

  /**
   * Get metrics for all tutors
   */
  async getAllTutorMetrics(): Promise<TutorMetrics[]> {
    const result = await query(
      'SELECT * FROM tutor_metrics ORDER BY last_session_date DESC'
    );
    return result.rows;
  }

  /**
   * Get tutors at risk (high reschedule rate, no-shows, poor first sessions)
   */
  async getTutorsAtRisk(): Promise<any[]> {
    const result = await query(
      `SELECT
        t.id,
        t.name,
        t.email,
        tm.*
       FROM tutors t
       JOIN tutor_metrics tm ON tm.tutor_id = t.id
       WHERE
         tm.reschedule_rate > 0.3
         OR tm.no_show_count >= 2
         OR (tm.first_session_count > 0 AND tm.poor_first_session_count::float / tm.first_session_count > 0.5)
         OR tm.average_rating < 3.5
       ORDER BY tm.last_session_date DESC`
    );

    return result.rows;
  }
}

export const tutorMetricsService = new TutorMetricsService();
