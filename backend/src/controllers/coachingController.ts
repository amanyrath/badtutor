import { Request, Response } from 'express';
import { query } from '../db/connection';

export class CoachingController {
  /**
   * Get all coaching opportunities
   */
  async getCoachingOpportunities(req: Request, res: Response) {
    try {
      const { status, severity, tutorId } = req.query;

      let queryText = `
        SELECT
          co.*,
          t.name as tutor_name,
          t.email as tutor_email,
          s.scheduled_at as session_date
        FROM coaching_opportunities co
        JOIN tutors t ON t.id = co.tutor_id
        LEFT JOIN sessions s ON s.id = co.session_id
        WHERE 1=1
      `;

      const params: any[] = [];
      let paramCount = 1;

      if (status) {
        queryText += ` AND co.status = $${paramCount}`;
        params.push(status);
        paramCount++;
      }

      if (severity) {
        queryText += ` AND co.severity = $${paramCount}`;
        params.push(severity);
        paramCount++;
      }

      if (tutorId) {
        queryText += ` AND co.tutor_id = $${paramCount}`;
        params.push(tutorId);
        paramCount++;
      }

      queryText += ' ORDER BY co.severity DESC, co.created_at DESC';

      const result = await query(queryText, params);
      res.json(result.rows);
    } catch (error: any) {
      console.error('Error getting coaching opportunities:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get a specific coaching opportunity
   */
  async getCoachingOpportunity(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const result = await query(
        `SELECT
          co.*,
          t.name as tutor_name,
          t.email as tutor_email,
          s.scheduled_at as session_date,
          s.student_feedback,
          s.rating
        FROM coaching_opportunities co
        JOIN tutors t ON t.id = co.tutor_id
        LEFT JOIN sessions s ON s.id = co.session_id
        WHERE co.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Coaching opportunity not found' });
      }

      res.json(result.rows[0]);
    } catch (error: any) {
      console.error('Error getting coaching opportunity:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Update coaching opportunity status
   */
  async updateCoachingOpportunity(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status, assigned_to, resolution_notes } = req.body;

      const updates: string[] = [];
      const params: any[] = [];
      let paramCount = 1;

      if (status) {
        updates.push(`status = $${paramCount}`);
        params.push(status);
        paramCount++;

        if (status === 'resolved') {
          updates.push(`resolved_at = CURRENT_TIMESTAMP`);
        }
      }

      if (assigned_to !== undefined) {
        updates.push(`assigned_to = $${paramCount}`);
        params.push(assigned_to);
        paramCount++;
      }

      if (resolution_notes !== undefined) {
        updates.push(`resolution_notes = $${paramCount}`);
        params.push(resolution_notes);
        paramCount++;
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(id);

      const result = await query(
        `UPDATE coaching_opportunities
         SET ${updates.join(', ')}
         WHERE id = $${paramCount}
         RETURNING *`,
        params
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Coaching opportunity not found' });
      }

      res.json(result.rows[0]);
    } catch (error: any) {
      console.error('Error updating coaching opportunity:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get coaching opportunity stats
   */
  async getCoachingStats(req: Request, res: Response) {
    try {
      const result = await query(
        `SELECT
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'open') as open,
          COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress,
          COUNT(*) FILTER (WHERE status = 'resolved') as resolved,
          COUNT(*) FILTER (WHERE severity = 'critical') as critical,
          COUNT(*) FILTER (WHERE severity = 'high') as high,
          COUNT(*) FILTER (WHERE severity = 'medium') as medium,
          COUNT(*) FILTER (WHERE severity = 'low') as low
         FROM coaching_opportunities
         WHERE created_at > CURRENT_DATE - INTERVAL '30 days'`
      );

      res.json(result.rows[0]);
    } catch (error: any) {
      console.error('Error getting coaching stats:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Create intervention
   */
  async createIntervention(req: Request, res: Response) {
    try {
      const {
        coaching_opportunity_id,
        tutor_id,
        intervention_type,
        description,
        implemented_by
      } = req.body;

      const result = await query(
        `INSERT INTO interventions (
          coaching_opportunity_id,
          tutor_id,
          intervention_type,
          description,
          implemented_at,
          implemented_by
        ) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, $5)
        RETURNING *`,
        [coaching_opportunity_id, tutor_id, intervention_type, description, implemented_by]
      );

      // Update coaching opportunity status
      await query(
        `UPDATE coaching_opportunities
         SET status = 'in_progress', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [coaching_opportunity_id]
      );

      res.status(201).json(result.rows[0]);
    } catch (error: any) {
      console.error('Error creating intervention:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get interventions for a coaching opportunity
   */
  async getInterventions(req: Request, res: Response) {
    try {
      const { coachingOpportunityId } = req.params;

      const result = await query(
        `SELECT * FROM interventions
         WHERE coaching_opportunity_id = $1
         ORDER BY implemented_at DESC`,
        [coachingOpportunityId]
      );

      res.json(result.rows);
    } catch (error: any) {
      console.error('Error getting interventions:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

export const coachingController = new CoachingController();
