export interface Tutor {
  id: number;
  external_id: string;
  name: string;
  email: string;
  status: string;
  total_sessions?: number;
  completed_sessions?: number;
  average_rating?: number;
  average_performance_score?: number;
  reschedule_rate?: number;
  no_show_rate?: number;
  no_show_count?: number;
  poor_first_session_count?: number;
  first_session_count?: number;
}

export interface Session {
  id: number;
  external_id: string;
  tutor_id: number;
  student_id: string;
  scheduled_at: string;
  status: string;
  rating?: number;
  overall_score?: number;
  ai_analysis?: string;
  student_feedback?: string;
}

export interface CoachingOpportunity {
  id: number;
  tutor_id: number;
  tutor_name?: string;
  tutor_email?: string;
  session_id?: number;
  opportunity_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  recommended_action: string;
  status: 'open' | 'in_progress' | 'resolved' | 'dismissed';
  created_at: string;
  session_date?: string;
}

export interface ChurnPrediction {
  id: number;
  tutor_id: number;
  risk_score: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  contributing_factors: any;
  predicted_churn_date?: string;
  confidence_level: number;
}

export interface OverviewAnalytics {
  total_tutors: number;
  sessions_today: number;
  active_coaching_opportunities: {
    total: number;
    critical: number;
    high: number;
  };
  high_risk_tutors: number;
  average_performance_score: number;
  sessions_by_status: Record<string, number>;
  first_session_success_rate: number;
}

export interface RetentionMetrics {
  poor_first_sessions_30d: number;
  tutors_high_reschedule_rate: number;
  tutors_at_no_show_risk: number;
}
