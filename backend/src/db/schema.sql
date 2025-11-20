-- Tutors table
CREATE TABLE IF NOT EXISTS tutors (
    id SERIAL PRIMARY KEY,
    external_id VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
    id SERIAL PRIMARY KEY,
    external_id VARCHAR(255) UNIQUE NOT NULL,
    tutor_id INTEGER REFERENCES tutors(id),
    student_id VARCHAR(255) NOT NULL,
    scheduled_at TIMESTAMP NOT NULL,
    actual_start_time TIMESTAMP,
    actual_end_time TIMESTAMP,
    duration_minutes INTEGER,
    status VARCHAR(50) NOT NULL, -- scheduled, completed, cancelled, no_show, rescheduled
    is_first_session BOOLEAN DEFAULT false,
    rating INTEGER, -- 1-5
    student_feedback TEXT,
    tutor_notes TEXT,
    subject VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Performance evaluations table
CREATE TABLE IF NOT EXISTS performance_evaluations (
    id SERIAL PRIMARY KEY,
    session_id INTEGER REFERENCES sessions(id) UNIQUE,
    tutor_id INTEGER REFERENCES tutors(id),
    overall_score DECIMAL(3,2), -- 0.00 to 5.00
    punctuality_score DECIMAL(3,2),
    engagement_score DECIMAL(3,2),
    content_quality_score DECIMAL(3,2),
    communication_score DECIMAL(3,2),
    ai_analysis TEXT,
    strengths TEXT[],
    areas_for_improvement TEXT[],
    evaluation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Churn predictions table
CREATE TABLE IF NOT EXISTS churn_predictions (
    id SERIAL PRIMARY KEY,
    tutor_id INTEGER REFERENCES tutors(id),
    risk_score DECIMAL(3,2), -- 0.00 to 1.00
    risk_level VARCHAR(20), -- low, medium, high, critical
    contributing_factors JSONB,
    predicted_churn_date DATE,
    confidence_level DECIMAL(3,2),
    prediction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Coaching opportunities table
CREATE TABLE IF NOT EXISTS coaching_opportunities (
    id SERIAL PRIMARY KEY,
    tutor_id INTEGER REFERENCES tutors(id),
    session_id INTEGER REFERENCES sessions(id),
    opportunity_type VARCHAR(100) NOT NULL, -- poor_first_session, high_reschedule, no_show_risk, low_rating, etc.
    severity VARCHAR(20) NOT NULL, -- low, medium, high, critical
    description TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'open', -- open, in_progress, resolved, dismissed
    assigned_to VARCHAR(255),
    resolution_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Interventions table
CREATE TABLE IF NOT EXISTS interventions (
    id SERIAL PRIMARY KEY,
    coaching_opportunity_id INTEGER REFERENCES coaching_opportunities(id),
    tutor_id INTEGER REFERENCES tutors(id),
    intervention_type VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    implemented_at TIMESTAMP,
    implemented_by VARCHAR(255),
    outcome TEXT,
    effectiveness_score DECIMAL(3,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tutor metrics (aggregated statistics)
CREATE TABLE IF NOT EXISTS tutor_metrics (
    id SERIAL PRIMARY KEY,
    tutor_id INTEGER REFERENCES tutors(id) UNIQUE,
    total_sessions INTEGER DEFAULT 0,
    completed_sessions INTEGER DEFAULT 0,
    cancelled_sessions INTEGER DEFAULT 0,
    no_show_count INTEGER DEFAULT 0,
    reschedule_count INTEGER DEFAULT 0,
    average_rating DECIMAL(3,2),
    average_performance_score DECIMAL(3,2),
    first_session_count INTEGER DEFAULT 0,
    poor_first_session_count INTEGER DEFAULT 0,
    reschedule_rate DECIMAL(5,4), -- percentage as decimal
    no_show_rate DECIMAL(5,4),
    last_session_date TIMESTAMP,
    last_calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_sessions_tutor_id ON sessions(tutor_id);
CREATE INDEX IF NOT EXISTS idx_sessions_scheduled_at ON sessions(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);
CREATE INDEX IF NOT EXISTS idx_performance_evaluations_tutor_id ON performance_evaluations(tutor_id);
CREATE INDEX IF NOT EXISTS idx_churn_predictions_tutor_id ON churn_predictions(tutor_id);
CREATE INDEX IF NOT EXISTS idx_churn_predictions_risk_level ON churn_predictions(risk_level);
CREATE INDEX IF NOT EXISTS idx_coaching_opportunities_tutor_id ON coaching_opportunities(tutor_id);
CREATE INDEX IF NOT EXISTS idx_coaching_opportunities_status ON coaching_opportunities(status);
CREATE INDEX IF NOT EXISTS idx_coaching_opportunities_severity ON coaching_opportunities(severity);
