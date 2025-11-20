export interface Tutor {
  id: number;
  external_id: string;
  name: string;
  email: string;
  status: string;
  created_at: Date;
  updated_at: Date;
}

export interface Session {
  id: number;
  external_id: string;
  tutor_id: number;
  student_id: string;
  scheduled_at: Date;
  actual_start_time?: Date;
  actual_end_time?: Date;
  duration_minutes?: number;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show' | 'rescheduled';
  is_first_session: boolean;
  rating?: number;
  student_feedback?: string;
  tutor_notes?: string;
  subject?: string;
  created_at: Date;
  updated_at: Date;
}

export interface PerformanceEvaluation {
  id: number;
  session_id: number;
  tutor_id: number;
  overall_score: number;
  punctuality_score: number;
  engagement_score: number;
  content_quality_score: number;
  communication_score: number;
  ai_analysis: string;
  strengths: string[];
  areas_for_improvement: string[];
  evaluation_date: Date;
  created_at: Date;
}

export interface ChurnPrediction {
  id: number;
  tutor_id: number;
  risk_score: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  contributing_factors: {
    factor: string;
    impact: number;
    description: string;
  }[];
  predicted_churn_date?: Date;
  confidence_level: number;
  prediction_date: Date;
  is_active: boolean;
  created_at: Date;
}

export interface CoachingOpportunity {
  id: number;
  tutor_id: number;
  session_id?: number;
  opportunity_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  recommended_action: string;
  status: 'open' | 'in_progress' | 'resolved' | 'dismissed';
  assigned_to?: string;
  resolution_notes?: string;
  created_at: Date;
  resolved_at?: Date;
  updated_at: Date;
}

export interface TutorMetrics {
  id: number;
  tutor_id: number;
  total_sessions: number;
  completed_sessions: number;
  cancelled_sessions: number;
  no_show_count: number;
  reschedule_count: number;
  average_rating: number;
  average_performance_score: number;
  first_session_count: number;
  poor_first_session_count: number;
  reschedule_rate: number;
  no_show_rate: number;
  last_session_date?: Date;
  last_calculated_at: Date;
  updated_at: Date;
}

export interface AIAnalysisResult {
  overall_score: number;
  punctuality_score: number;
  engagement_score: number;
  content_quality_score: number;
  communication_score: number;
  analysis: string;
  strengths: string[];
  areas_for_improvement: string[];
  coaching_recommendations: string[];
}

export interface ChurnRiskAnalysis {
  risk_score: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  contributing_factors: {
    factor: string;
    impact: number;
    description: string;
  }[];
  predicted_days_until_churn?: number;
  confidence: number;
  recommendations: string[];
}
