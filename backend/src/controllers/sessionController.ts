import { Request, Response } from 'express';
import { sessionService } from '../services/sessionService';
import { query } from '../db/connection';

export class SessionController {
  /**
   * Create a new session
   */
  async createSession(req: Request, res: Response) {
    try {
      const session = await sessionService.createSession(req.body);
      res.status(201).json(session);
    } catch (error: any) {
      console.error('Error creating session:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Update a session (e.g., when it completes)
   */
  async updateSession(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const updates = req.body;

      const result = await query(
        `UPDATE sessions SET
          actual_start_time = COALESCE($1, actual_start_time),
          actual_end_time = COALESCE($2, actual_end_time),
          duration_minutes = COALESCE($3, duration_minutes),
          status = COALESCE($4, status),
          rating = COALESCE($5, rating),
          student_feedback = COALESCE($6, student_feedback),
          tutor_notes = COALESCE($7, tutor_notes),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $8
        RETURNING *`,
        [
          updates.actual_start_time,
          updates.actual_end_time,
          updates.duration_minutes,
          updates.status,
          updates.rating,
          updates.student_feedback,
          updates.tutor_notes,
          id,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }

      const session = result.rows[0];

      // If session is completed, trigger processing
      if (session.status === 'completed') {
        // Process asynchronously
        sessionService.processCompletedSession(session.id).catch(err => {
          console.error('Error processing completed session:', err);
        });
      }

      res.json(session);
    } catch (error: any) {
      console.error('Error updating session:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get session by ID with performance evaluation
   */
  async getSession(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const result = await query(
        `SELECT
          s.*,
          pe.overall_score,
          pe.ai_analysis,
          pe.strengths,
          pe.areas_for_improvement
        FROM sessions s
        LEFT JOIN performance_evaluations pe ON pe.session_id = s.id
        WHERE s.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }

      res.json(result.rows[0]);
    } catch (error: any) {
      console.error('Error getting session:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Get sessions for a tutor
   */
  async getTutorSessions(req: Request, res: Response) {
    try {
      const { tutorId } = req.params;
      const limit = parseInt(req.query.limit as string) || 50;

      const sessions = await sessionService.getTutorSessions(parseInt(tutorId), limit);
      res.json(sessions);
    } catch (error: any) {
      console.error('Error getting tutor sessions:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Manually trigger session processing
   */
  async processSession(req: Request, res: Response) {
    try {
      const { id } = req.params;

      await sessionService.processCompletedSession(parseInt(id));

      res.json({ message: 'Session processed successfully' });
    } catch (error: any) {
      console.error('Error processing session:', error);
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Bulk create sessions (for testing/demo)
   */
  async bulkCreateSessions(req: Request, res: Response) {
    try {
      const { sessions } = req.body;

      const created = [];
      for (const sessionData of sessions) {
        const session = await sessionService.createSession(sessionData);
        created.push(session);

        // If completed, process it
        if (session.status === 'completed') {
          await sessionService.processCompletedSession(session.id);
        }
      }

      res.status(201).json({
        message: `Created ${created.length} sessions`,
        sessions: created
      });
    } catch (error: any) {
      console.error('Error bulk creating sessions:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

export const sessionController = new SessionController();
