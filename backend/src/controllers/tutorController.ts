import { Request, Response } from 'express';
import { query } from '../db/connection';
import { tutorMetricsService } from '../services/tutorMetricsService';

export class TutorController {
  /**
   * Create a new tutor
   */
  async createTutor(req: Request, res: Response) {
    try {
      const { external_id, name, email, status } = req.body;

      const result = await query(
        `INSERT INTO tutors (external_id, name, email, status)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [external_id, name, email, status || 'active']
      );

      const tutor = result.rows[0];

      // Create initial metrics
      await tutorMetricsService.getTutorMetrics(tutor.id);

      res.status(201).json(tutor);
    } catch (error: any) {
      console.error('Error creating tutor:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get all tutors
   */
  async getAllTutors(req: Request, res: Response) {
    try {
      const result = await query('SELECT * FROM tutors ORDER BY created_at DESC');
      res.json(result.rows);
    } catch (error: any) {
      console.error('Error getting tutors:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get tutor by ID with metrics
   */
  async getTutor(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const result = await query(
        `SELECT
          t.*,
          tm.total_sessions,
          tm.completed_sessions,
          tm.average_rating,
          tm.average_performance_score,
          tm.reschedule_rate,
          tm.no_show_rate,
          tm.no_show_count,
          tm.poor_first_session_count,
          tm.first_session_count
        FROM tutors t
        LEFT JOIN tutor_metrics tm ON tm.tutor_id = t.id
        WHERE t.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Tutor not found' });
      }

      res.json(result.rows[0]);
    } catch (error: any) {
      console.error('Error getting tutor:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get tutor dashboard data
   */
  async getTutorDashboard(req: Request, res: Response) {
    try {
      const { id } = req.params;

      // Get tutor with metrics
      const tutorResult = await query(
        `SELECT
          t.*,
          tm.*
        FROM tutors t
        LEFT JOIN tutor_metrics tm ON tm.tutor_id = t.id
        WHERE t.id = $1`,
        [id]
      );

      if (tutorResult.rows.length === 0) {
        return res.status(404).json({ error: 'Tutor not found' });
      }

      // Get recent sessions
      const sessionsResult = await query(
        `SELECT s.*, pe.overall_score, pe.ai_analysis
         FROM sessions s
         LEFT JOIN performance_evaluations pe ON pe.session_id = s.id
         WHERE s.tutor_id = $1
         ORDER BY s.scheduled_at DESC
         LIMIT 10`,
        [id]
      );

      // Get active coaching opportunities
      const coachingResult = await query(
        `SELECT * FROM coaching_opportunities
         WHERE tutor_id = $1 AND status != 'resolved'
         ORDER BY severity DESC, created_at DESC`,
        [id]
      );

      // Get latest churn prediction
      const churnResult = await query(
        `SELECT * FROM churn_predictions
         WHERE tutor_id = $1 AND is_active = true
         ORDER BY prediction_date DESC
         LIMIT 1`,
        [id]
      );

      res.json({
        tutor: tutorResult.rows[0],
        recent_sessions: sessionsResult.rows,
        coaching_opportunities: coachingResult.rows,
        churn_prediction: churnResult.rows[0] || null,
      });
    } catch (error: any) {
      console.error('Error getting tutor dashboard:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get tutors at risk
   */
  async getTutorsAtRisk(req: Request, res: Response) {
    try {
      const tutors = await tutorMetricsService.getTutorsAtRisk();
      res.json(tutors);
    } catch (error: any) {
      console.error('Error getting tutors at risk:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

export const tutorController = new TutorController();
