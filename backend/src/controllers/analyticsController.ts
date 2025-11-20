import { Request, Response } from 'express';
import { query } from '../db/connection';

export class AnalyticsController {
  /**
   * Get overview dashboard analytics
   */
  async getOverview(req: Request, res: Response) {
    try {
      // Total tutors
      const tutorsResult = await query('SELECT COUNT(*) as count FROM tutors WHERE status = $1', ['active']);
      const totalTutors = parseInt(tutorsResult.rows[0].count);

      // Total sessions today
      const todaySessionsResult = await query(
        `SELECT COUNT(*) as count FROM sessions
         WHERE DATE(scheduled_at) = CURRENT_DATE`
      );
      const todaySessionsCount = parseInt(todaySessionsResult.rows[0].count);

      // Active coaching opportunities
      const coachingResult = await query(
        `SELECT
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE severity = 'critical') as critical,
          COUNT(*) FILTER (WHERE severity = 'high') as high
         FROM coaching_opportunities
         WHERE status = 'open'`
      );
      const coachingStats = coachingResult.rows[0];

      // High-risk tutors
      const highRiskResult = await query(
        `SELECT COUNT(*) as count FROM churn_predictions
         WHERE is_active = true AND risk_level IN ('high', 'critical')`
      );
      const highRiskCount = parseInt(highRiskResult.rows[0].count);

      // Average performance score (last 30 days)
      const avgScoreResult = await query(
        `SELECT AVG(overall_score) as avg_score
         FROM performance_evaluations
         WHERE evaluation_date > CURRENT_DATE - INTERVAL '30 days'`
      );
      const avgScore = parseFloat(avgScoreResult.rows[0].avg_score || '0');

      // Sessions by status (last 7 days)
      const statusResult = await query(
        `SELECT status, COUNT(*) as count
         FROM sessions
         WHERE scheduled_at > CURRENT_DATE - INTERVAL '7 days'
         GROUP BY status`
      );

      const sessionsByStatus = statusResult.rows.reduce((acc, row) => {
        acc[row.status] = parseInt(row.count);
        return acc;
      }, {} as Record<string, number>);

      // First session success rate
      const firstSessionResult = await query(
        `SELECT
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE s.rating >= 4 OR pe.overall_score >= 4.0) as successful
         FROM sessions s
         LEFT JOIN performance_evaluations pe ON pe.session_id = s.id
         WHERE s.is_first_session = true
           AND s.status = 'completed'
           AND s.scheduled_at > CURRENT_DATE - INTERVAL '30 days'`
      );

      const firstSessionData = firstSessionResult.rows[0];
      const firstSessionSuccessRate = firstSessionData.total > 0
        ? (parseFloat(firstSessionData.successful) / parseFloat(firstSessionData.total)) * 100
        : 0;

      res.json({
        total_tutors: totalTutors,
        sessions_today: todaySessionsCount,
        active_coaching_opportunities: {
          total: parseInt(coachingStats.total || '0'),
          critical: parseInt(coachingStats.critical || '0'),
          high: parseInt(coachingStats.high || '0'),
        },
        high_risk_tutors: highRiskCount,
        average_performance_score: avgScore,
        sessions_by_status: sessionsByStatus,
        first_session_success_rate: firstSessionSuccessRate,
      });
    } catch (error: any) {
      console.error('Error getting overview analytics:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get performance trends
   */
  async getPerformanceTrends(req: Request, res: Response) {
    try {
      const days = parseInt(req.query.days as string) || 30;

      const result = await query(
        `SELECT
          DATE(evaluation_date) as date,
          AVG(overall_score) as avg_score,
          COUNT(*) as session_count
         FROM performance_evaluations
         WHERE evaluation_date > CURRENT_DATE - INTERVAL '${days} days'
         GROUP BY DATE(evaluation_date)
         ORDER BY date ASC`
      );

      res.json(result.rows);
    } catch (error: any) {
      console.error('Error getting performance trends:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get retention metrics
   */
  async getRetentionMetrics(req: Request, res: Response) {
    try {
      // Poor first sessions
      const poorFirstResult = await query(
        `SELECT COUNT(*) as count
         FROM sessions s
         LEFT JOIN performance_evaluations pe ON pe.session_id = s.id
         WHERE s.is_first_session = true
           AND s.status = 'completed'
           AND (s.rating < 3 OR pe.overall_score < 3.5)
           AND s.scheduled_at > CURRENT_DATE - INTERVAL '30 days'`
      );

      // High reschedule tutors
      const highRescheduleResult = await query(
        `SELECT COUNT(*) as count
         FROM tutor_metrics
         WHERE reschedule_rate > 0.3`
      );

      // No-show risks
      const noShowRiskResult = await query(
        `SELECT COUNT(*) as count
         FROM tutor_metrics
         WHERE no_show_count >= 2`
      );

      res.json({
        poor_first_sessions_30d: parseInt(poorFirstResult.rows[0].count),
        tutors_high_reschedule_rate: parseInt(highRescheduleResult.rows[0].count),
        tutors_at_no_show_risk: parseInt(noShowRiskResult.rows[0].count),
      });
    } catch (error: any) {
      console.error('Error getting retention metrics:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get churn risk distribution
   */
  async getChurnRiskDistribution(req: Request, res: Response) {
    try {
      const result = await query(
        `SELECT
          risk_level,
          COUNT(*) as count
         FROM churn_predictions
         WHERE is_active = true
         GROUP BY risk_level`
      );

      const distribution = {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
      };

      result.rows.forEach(row => {
        distribution[row.risk_level as keyof typeof distribution] = parseInt(row.count);
      });

      res.json(distribution);
    } catch (error: any) {
      console.error('Error getting churn risk distribution:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

export const analyticsController = new AnalyticsController();
