# BadTutor - Tutor Performance Evaluation System

An AI-powered system that evaluates tutor performance, predicts churn risk, and provides actionable coaching insights for every tutoring session.

## 🎯 The Challenge

Create an automated system that:
- Evaluates tutor performance across every session
- Identifies coaching opportunities
- Predicts which tutors will churn
- Recommends interventions
- Processes 3,000 daily sessions
- Provides actionable insights within 1 hour of session completion

## 🚀 Key Features

### 1. **AI-Powered Performance Evaluation**
- Analyzes every completed session using GPT-4
- Generates scores across 5 dimensions: overall, punctuality, engagement, content quality, communication
- Provides detailed analysis, strengths, and areas for improvement
- Delivers actionable coaching recommendations

### 2. **Churn Prediction & Risk Scoring**
- Predicts tutor churn risk using historical patterns and AI analysis
- Considers key indicators:
  - 24% of churners fail at first session (threshold: score < 3.5)
  - 98.2% of reschedules are tutor-initiated (threshold: >30% reschedule rate)
  - 16% of tutor replacements due to no-shows (threshold: ≥2 no-shows)
- Assigns risk levels: low, medium, high, critical
- Provides confidence scores and predicted churn timeline

### 3. **Pattern Detection**
- **Poor First Sessions**: Immediate flagging when first session scores < 3.5
- **High Rescheduling**: Alerts when tutor reschedule rate exceeds 30%
- **No-Show Risk**: Escalating alerts after 2+ no-shows
- **Low Ratings**: Immediate intervention for ratings ≤ 2/5
- **Punctuality Issues**: Tracking lateness patterns

### 4. **Coaching Opportunities**
- Automatically generates coaching opportunities with:
  - Severity levels (low, medium, high, critical)
  - Clear problem descriptions
  - Recommended actions
  - Status tracking (open, in progress, resolved)
- AI-powered intervention recommendations

### 5. **Comprehensive Dashboard**
- Real-time overview of system metrics
- Tutor performance tracking
- At-risk tutor identification
- Session analytics
- First session success rate monitoring
- Coaching opportunity management

## 🏗️ Architecture

### Backend (Node.js/Express/TypeScript)
```
backend/
├── src/
│   ├── controllers/      # API endpoints
│   ├── services/         # Business logic
│   │   ├── aiService.ts         # OpenAI integration
│   │   ├── sessionService.ts    # Session processing
│   │   └── tutorMetricsService.ts
│   ├── models/           # Data models
│   ├── routes/           # API routes
│   ├── db/               # Database connection & schema
│   └── server.ts         # Express app
```

### Frontend (React/TypeScript/Vite)
```
frontend/
├── src/
│   ├── components/       # Reusable components
│   ├── pages/            # Page components
│   │   ├── Dashboard.tsx
│   │   ├── TutorList.tsx
│   │   ├── TutorDetail.tsx
│   │   ├── CoachingOpportunities.tsx
│   │   └── Analytics.tsx
│   ├── services/         # API client
│   └── types/            # TypeScript types
```

### Database (PostgreSQL)
- tutors
- sessions
- performance_evaluations
- churn_predictions
- coaching_opportunities
- interventions
- tutor_metrics

## 🛠️ Technology Stack

**Backend:**
- Node.js + Express + TypeScript
- PostgreSQL (database)
- Redis (background jobs - optional)
- OpenAI GPT-4 (AI analysis)
- Bull (job queue - optional)

**Frontend:**
- React 18 + TypeScript
- Vite (build tool)
- TailwindCSS (styling)
- Recharts (data visualization)
- React Router (navigation)
- Axios (API client)

**Deployment:**
- Frontend: Vercel
- Backend: Railway
- Database: Railway PostgreSQL

## 📦 Installation & Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- OpenAI API key

### Local Development

1. **Clone the repository**
```bash
git clone <repository-url>
cd badtutor
```

2. **Set up the backend**
```bash
cd backend
npm install

# Create .env file
cp .env.example .env
# Edit .env and add your:
# - DATABASE_URL
# - OPENAI_API_KEY
# - Other environment variables

# Run database migrations
npm run db:migrate

# Seed demo data (optional)
npm run seed

# Start the server
npm run dev
```

3. **Set up the frontend**
```bash
cd frontend
npm install

# Start the development server
npm run dev
```

4. **Access the application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

### Docker Setup

```bash
# Create .env file with OPENAI_API_KEY
echo "OPENAI_API_KEY=your_key_here" > .env

# Start all services
docker-compose up -d

# Run migrations
docker-compose exec backend npm run db:migrate

# Seed demo data
docker-compose exec backend npm run seed
```

## 📊 API Endpoints

### Tutors
- `GET /api/tutors` - Get all tutors
- `GET /api/tutors/:id` - Get tutor details
- `GET /api/tutors/:id/dashboard` - Get tutor dashboard
- `GET /api/tutors/at-risk` - Get at-risk tutors
- `POST /api/tutors` - Create tutor

### Sessions
- `POST /api/sessions` - Create session
- `PUT /api/sessions/:id` - Update session
- `POST /api/sessions/:id/process` - Process completed session
- `POST /api/sessions/bulk` - Bulk create sessions

### Analytics
- `GET /api/analytics/overview` - Dashboard overview
- `GET /api/analytics/performance-trends` - Performance trends
- `GET /api/analytics/retention` - Retention metrics
- `GET /api/analytics/churn-risk` - Churn risk distribution

### Coaching
- `GET /api/coaching-opportunities` - List coaching opportunities
- `GET /api/coaching-opportunities/:id` - Get opportunity details
- `PUT /api/coaching-opportunities/:id` - Update opportunity
- `POST /api/interventions` - Create intervention

## 🎥 Demo Workflow

1. **Create Tutors**: Add tutors to the system
2. **Log Sessions**: Sessions are created as they occur (scheduled → completed)
3. **Automatic Processing**: When a session completes:
   - AI analyzes the session
   - Performance evaluation is generated
   - Tutor metrics are updated
   - Coaching opportunities are detected
   - Churn risk is assessed
4. **Dashboard**: View real-time insights
5. **Coaching**: Review and act on coaching opportunities
6. **Analytics**: Track trends and performance

## 🤖 AI Prompting Strategy

The system uses sophisticated prompting techniques:

### Session Analysis Prompt
- Provides full session context (status, duration, ratings, feedback)
- Includes historical tutor metrics
- Requests structured JSON output with specific scores
- Asks for actionable coaching recommendations

### Churn Prediction Prompt
- Incorporates research-based indicators (24% first session failure, 98.2% tutor-initiated reschedules, 16% no-show replacements)
- Analyzes historical patterns
- Requests contributing factors with impact scores
- Generates confidence-weighted predictions

### Coaching Recommendations Prompt
- Context-specific issue analysis
- Actionable, specific recommendations
- Severity assessment
- Focus on "why" rather than "what"

## 💰 Cost Analysis

See [COST_ANALYSIS.md](./docs/COST_ANALYSIS.md) for detailed breakdown.

**Summary for 3,000 daily sessions:**
- OpenAI API: ~$150-300/month
- Railway (Backend + DB): ~$20-50/month
- Vercel (Frontend): Free tier sufficient
- **Total: ~$170-350/month**

**ROI Calculation:**
- If prevents 2 tutor churns/month (training cost: $2,000/tutor)
- Savings: $4,000/month
- **ROI: 1,000%+**

## 🗺️ 90-Day Roadmap

See [ROADMAP.md](./docs/ROADMAP.md) for detailed implementation plan.

**Phase 1 (Days 1-30): Production Hardening**
- Performance optimization
- Error handling & monitoring
- Security hardening
- Integration testing

**Phase 2 (Days 31-60): Advanced Features**
- Real-time processing
- Advanced ML models
- Automated interventions
- Mobile support

**Phase 3 (Days 61-90): Scale & Optimize**
- Multi-region deployment
- Advanced analytics
- Custom AI fine-tuning
- A/B testing framework

## 🔒 Security Considerations

- Environment variables for sensitive data
- API authentication (implement JWT)
- SQL injection prevention (parameterized queries)
- XSS protection (React auto-escaping)
- CORS configuration
- Rate limiting (implement)
- Input validation (express-validator)

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 📈 Monitoring

Recommended tools:
- **Backend**: Sentry (errors), DataDog (APM)
- **Database**: Railway metrics, pg_stat_statements
- **Frontend**: Vercel Analytics
- **AI Usage**: OpenAI usage dashboard

## 🤝 Contributing

This was built as a 48-hour challenge demo. For production use:
1. Add comprehensive testing
2. Implement authentication
3. Add rate limiting
4. Set up monitoring
5. Implement CI/CD
6. Add data retention policies

## 📄 License

MIT

## 👥 Team

Built with AI coding assistants (Claude Code) as part of the 48-hour challenge.

## 🙏 Acknowledgments

- OpenAI for GPT-4 API
- Railway for deployment platform
- Vercel for frontend hosting
