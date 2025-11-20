import OpenAI from 'openai';
import { Session, TutorMetrics, AIAnalysisResult, ChurnRiskAnalysis } from '../types';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export class AIService {
  /**
   * Analyze a tutoring session using AI to provide performance evaluation
   */
  async analyzeSession(session: Session, tutorMetrics?: TutorMetrics): Promise<AIAnalysisResult> {
    const prompt = this.buildSessionAnalysisPrompt(session, tutorMetrics);

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: `You are an expert tutor coach analyzing tutoring sessions. Provide detailed, actionable feedback that helps tutors improve. Focus on specific behaviors and outcomes. Return your analysis as JSON.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      });

      const result = JSON.parse(completion.choices[0].message.content || '{}');

      return {
        overall_score: result.overall_score || 3.0,
        punctuality_score: result.punctuality_score || 3.0,
        engagement_score: result.engagement_score || 3.0,
        content_quality_score: result.content_quality_score || 3.0,
        communication_score: result.communication_score || 3.0,
        analysis: result.analysis || '',
        strengths: result.strengths || [],
        areas_for_improvement: result.areas_for_improvement || [],
        coaching_recommendations: result.coaching_recommendations || [],
      };
    } catch (error) {
      console.error('Error analyzing session with AI:', error);
      throw new Error('Failed to analyze session');
    }
  }

  /**
   * Predict churn risk for a tutor based on their metrics and history
   */
  async predictChurnRisk(
    tutor: { id: number; name: string; email: string },
    metrics: TutorMetrics,
    recentSessions: Session[]
  ): Promise<ChurnRiskAnalysis> {
    const prompt = this.buildChurnPredictionPrompt(tutor, metrics, recentSessions);

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: `You are an expert in workforce retention analytics. Analyze tutor behavior patterns and predict churn risk. Consider:
            - 24% of churners fail at first session
            - 98.2% of reschedules are tutor-initiated (high rescheduling indicates problems)
            - 16% of tutor replacements are due to no-shows
            - Poor ratings and declining engagement are key indicators
            Return your analysis as JSON with risk_score (0-1), risk_level, contributing_factors (array of {factor, impact 0-1, description}), predicted_days_until_churn, confidence (0-1), and recommendations (array).`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.5,
      });

      const result = JSON.parse(completion.choices[0].message.content || '{}');

      return {
        risk_score: result.risk_score || 0,
        risk_level: this.determineRiskLevel(result.risk_score || 0),
        contributing_factors: result.contributing_factors || [],
        predicted_days_until_churn: result.predicted_days_until_churn,
        confidence: result.confidence || 0.5,
        recommendations: result.recommendations || [],
      };
    } catch (error) {
      console.error('Error predicting churn with AI:', error);
      throw new Error('Failed to predict churn risk');
    }
  }

  /**
   * Generate coaching recommendations based on patterns
   */
  async generateCoachingRecommendations(
    tutorId: number,
    issueType: string,
    context: any
  ): Promise<{ description: string; recommended_action: string; severity: 'low' | 'medium' | 'high' | 'critical' }> {
    const prompt = `Analyze this tutoring issue and provide coaching recommendations:

Issue Type: ${issueType}
Context: ${JSON.stringify(context, null, 2)}

Provide:
1. A clear description of the problem
2. Specific recommended actions
3. Severity level (low, medium, high, critical)

Return as JSON with fields: description, recommended_action, severity`;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert tutor coach providing actionable recommendations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      });

      const result = JSON.parse(completion.choices[0].message.content || '{}');
      return {
        description: result.description || 'Issue detected',
        recommended_action: result.recommended_action || 'Review with tutor',
        severity: result.severity || 'medium',
      };
    } catch (error) {
      console.error('Error generating coaching recommendations:', error);
      return {
        description: `${issueType} detected`,
        recommended_action: 'Manual review required',
        severity: 'medium',
      };
    }
  }

  private buildSessionAnalysisPrompt(session: Session, metrics?: TutorMetrics): string {
    return `Analyze this tutoring session and provide scores (1-5 scale) and feedback:

Session Details:
- Status: ${session.status}
- Duration: ${session.duration_minutes || 'N/A'} minutes
- Scheduled: ${session.scheduled_at}
- Actual Start: ${session.actual_start_time || 'N/A'}
- Is First Session: ${session.is_first_session}
- Student Rating: ${session.rating || 'N/A'}/5
- Student Feedback: ${session.student_feedback || 'None provided'}
- Tutor Notes: ${session.tutor_notes || 'None provided'}
- Subject: ${session.subject || 'N/A'}

${metrics ? `Tutor Historical Metrics:
- Total Sessions: ${metrics.total_sessions}
- Average Rating: ${metrics.average_rating || 'N/A'}
- No-show Count: ${metrics.no_show_count}
- Reschedule Rate: ${(metrics.reschedule_rate * 100).toFixed(1)}%
- First Session Success: ${metrics.first_session_count - metrics.poor_first_session_count}/${metrics.first_session_count}
` : ''}

Provide JSON with:
- overall_score: 1-5
- punctuality_score: 1-5 (based on start time vs scheduled)
- engagement_score: 1-5 (based on feedback and notes)
- content_quality_score: 1-5 (based on student feedback)
- communication_score: 1-5 (based on tutor notes quality and student feedback)
- analysis: detailed analysis paragraph
- strengths: array of specific strengths observed
- areas_for_improvement: array of specific areas to improve
- coaching_recommendations: array of actionable coaching suggestions`;
  }

  private buildChurnPredictionPrompt(
    tutor: { id: number; name: string; email: string },
    metrics: TutorMetrics,
    recentSessions: Session[]
  ): string {
    return `Predict churn risk for this tutor:

Tutor: ${tutor.name} (${tutor.email})

Overall Metrics:
- Total Sessions: ${metrics.total_sessions}
- Completed: ${metrics.completed_sessions}
- Cancelled: ${metrics.cancelled_sessions}
- No-shows: ${metrics.no_show_count}
- Reschedules: ${metrics.reschedule_count}
- Average Rating: ${metrics.average_rating?.toFixed(2) || 'N/A'}
- Average Performance Score: ${metrics.average_performance_score?.toFixed(2) || 'N/A'}
- Reschedule Rate: ${(metrics.reschedule_rate * 100).toFixed(1)}%
- No-show Rate: ${(metrics.no_show_rate * 100).toFixed(1)}%
- First Sessions: ${metrics.first_session_count}
- Poor First Sessions: ${metrics.poor_first_session_count}

Recent Sessions (last ${recentSessions.length}):
${recentSessions.map((s, i) => `
  ${i + 1}. ${s.status} - Rating: ${s.rating || 'N/A'} - First Session: ${s.is_first_session}
     Feedback: ${s.student_feedback?.substring(0, 100) || 'None'}
`).join('')}

Key Indicators to Consider:
- 24% of churners fail at first session (threshold: score < 3.5)
- 98.2% of reschedules are tutor-initiated (threshold: >30% reschedule rate)
- 16% of replacements due to no-shows (threshold: >2 no-shows)

Provide JSON analysis with:
- risk_score: 0-1 (probability of churn in next 90 days)
- contributing_factors: array of {factor, impact (0-1), description}
- predicted_days_until_churn: estimated days (or null)
- confidence: 0-1 (confidence in prediction)
- recommendations: array of specific actions to reduce churn risk`;
  }

  private determineRiskLevel(riskScore: number): 'low' | 'medium' | 'high' | 'critical' {
    if (riskScore >= 0.8) return 'critical';
    if (riskScore >= 0.6) return 'high';
    if (riskScore >= 0.4) return 'medium';
    return 'low';
  }
}

export const aiService = new AIService();
