# Setup Guide - BadTutor System

Complete guide to getting the BadTutor system up and running locally and in production.

## Prerequisites

### Required Software
- **Node.js**: 18+ (LTS version recommended)
- **PostgreSQL**: 15+
- **Git**: Latest version
- **npm** or **yarn**: Latest version

### Required Services
- **OpenAI Account**: For GPT-4 API access
- **Railway Account** (for production deployment)
- **Vercel Account** (for frontend deployment)

### Optional Services
- **Redis**: For background jobs (can use Railway Redis)
- **Docker**: For containerized development

---

## Local Development Setup

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd badtutor
```

### Step 2: Set Up PostgreSQL Database

#### Option A: Local PostgreSQL

```bash
# On macOS with Homebrew
brew install postgresql@15
brew services start postgresql@15

# Create database
psql postgres
CREATE DATABASE badtutor;
CREATE USER badtutor WITH PASSWORD 'badtutor123';
GRANT ALL PRIVILEGES ON DATABASE badtutor TO badtutor;
\q
```

#### Option B: Docker PostgreSQL

```bash
docker run --name badtutor-postgres \
  -e POSTGRES_DB=badtutor \
  -e POSTGRES_USER=badtutor \
  -e POSTGRES_PASSWORD=badtutor123 \
  -p 5432:5432 \
  -d postgres:15-alpine
```

#### Option C: Railway PostgreSQL

1. Go to https://railway.app
2. Create new project
3. Add PostgreSQL database
4. Copy connection string

### Step 3: Set Up Backend

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your values
nano .env
```

**Update `.env` with:**
```env
PORT=3001
NODE_ENV=development

# Database - use your connection string
DATABASE_URL=postgresql://badtutor:badtutor123@localhost:5432/badtutor

# OpenAI - get from https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-...your-key-here...

# Redis (optional for local dev)
REDIS_URL=redis://localhost:6379

# Thresholds (defaults are fine)
CHURN_RISK_THRESHOLD=0.7
RESCHEDULE_RATE_THRESHOLD=0.3
NO_SHOW_THRESHOLD=2
FIRST_SESSION_SCORE_THRESHOLD=3.5
```

#### Run Database Migrations

```bash
# Install tsx globally for running TypeScript directly
npm install -g tsx

# Run migrations (creates tables)
tsx src/scripts/seed.ts
```

This will:
- Create all database tables
- Create sample tutors (8 tutors)
- Generate sample sessions (50-150 per tutor)
- Set up realistic test data

#### Start Backend Server

```bash
# Development mode (auto-reload)
npm run dev

# Production mode
npm run build
npm start
```

Backend should now be running at http://localhost:3001

**Test it:**
```bash
curl http://localhost:3001/api/health
# Should return: {"status":"ok","timestamp":"..."}
```

### Step 4: Set Up Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend should now be running at http://localhost:3000

**You're done!** Open http://localhost:3000 in your browser.

---

## Processing Demo Data

After seeding, you need to process the sessions to generate AI evaluations:

### Option 1: Process All Sessions via API

```bash
# Get all sessions
curl http://localhost:3001/api/tutors | jq '.[].id' | while read tutor_id; do
  curl "http://localhost:3001/api/tutors/$tutor_id/sessions" | \
    jq '.[].id' | while read session_id; do
      echo "Processing session $session_id"
      curl -X POST "http://localhost:3001/api/sessions/$session_id/process"
      sleep 2  # Rate limiting
    done
done
```

### Option 2: Process Sample Sessions

Create a script `backend/src/scripts/process-sessions.ts`:

```typescript
import { query } from '../db/connection';
import { sessionService } from '../services/sessionService';

async function processAllSessions() {
  console.log('🔄 Processing all completed sessions...');

  const result = await query(
    "SELECT id FROM sessions WHERE status = 'completed' ORDER BY id"
  );

  for (const row of result.rows) {
    try {
      console.log(`Processing session ${row.id}...`);
      await sessionService.processCompletedSession(row.id);
      console.log(`✅ Session ${row.id} processed`);

      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.error(`❌ Error processing session ${row.id}:`, error);
    }
  }

  console.log('✅ All sessions processed!');
  process.exit(0);
}

processAllSessions();
```

Run it:
```bash
tsx src/scripts/process-sessions.ts
```

**Note**: This will use your OpenAI API credits. Processing 100 sessions costs ~$3-4.

---

## Docker Setup (Easiest Option)

If you have Docker installed, this is the fastest way:

```bash
# Create .env file with your OpenAI key
echo "OPENAI_API_KEY=sk-your-key-here" > .env

# Start all services
docker-compose up -d

# Wait for services to start (30 seconds)
sleep 30

# Run migrations and seed data
docker-compose exec backend npm run seed

# Process sessions (optional)
docker-compose exec backend tsx src/scripts/process-sessions.ts

# View logs
docker-compose logs -f
```

Access:
- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- PostgreSQL: localhost:5432

Stop everything:
```bash
docker-compose down
```

---

## Production Deployment

### Deploy Backend to Railway

1. **Create Railway Account**: https://railway.app

2. **Create New Project**:
   ```bash
   # Install Railway CLI
   npm install -g @railway/cli

   # Login
   railway login

   # Link project
   cd backend
   railway init
   ```

3. **Add PostgreSQL**:
   - In Railway dashboard, click "New" → "Database" → "PostgreSQL"
   - Railway will automatically set DATABASE_URL environment variable

4. **Add Redis** (Optional):
   - Click "New" → "Database" → "Redis"
   - Railway will set REDIS_URL

5. **Set Environment Variables**:
   ```bash
   railway variables set OPENAI_API_KEY=sk-your-key-here
   railway variables set NODE_ENV=production
   railway variables set PORT=3001
   ```

6. **Deploy**:
   ```bash
   railway up
   ```

7. **Run Migrations**:
   ```bash
   railway run npm run seed
   ```

8. **Get Backend URL**:
   ```bash
   railway domain
   # Save this URL, you'll need it for frontend
   ```

### Deploy Frontend to Vercel

1. **Create Vercel Account**: https://vercel.com

2. **Update Frontend Config**:

   Edit `frontend/vercel.json`:
   ```json
   {
     "rewrites": [
       {
         "source": "/api/:path*",
         "destination": "https://your-backend-url.railway.app/api/:path*"
       }
     ]
   }
   ```

3. **Deploy**:
   ```bash
   cd frontend

   # Install Vercel CLI
   npm install -g vercel

   # Login
   vercel login

   # Deploy
   vercel --prod
   ```

4. **Your app is live!**
   - Vercel will give you a URL like: https://badtutor.vercel.app

### Custom Domain (Optional)

**Railway Backend**:
1. Go to Railway project settings
2. Click "Custom Domain"
3. Add your domain: `api.yourdomain.com`
4. Update DNS CNAME record

**Vercel Frontend**:
1. Go to Vercel project settings
2. Click "Domains"
3. Add your domain: `yourdomain.com`
4. Update DNS records as instructed

---

## Configuration

### Environment Variables Reference

#### Backend

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | 3001 | Server port |
| `NODE_ENV` | No | development | Environment (development/production) |
| `DATABASE_URL` | Yes | - | PostgreSQL connection string |
| `OPENAI_API_KEY` | Yes | - | OpenAI API key |
| `REDIS_URL` | No | - | Redis connection string (optional) |
| `CHURN_RISK_THRESHOLD` | No | 0.7 | Risk score threshold for alerts |
| `RESCHEDULE_RATE_THRESHOLD` | No | 0.3 | Reschedule rate threshold |
| `NO_SHOW_THRESHOLD` | No | 2 | No-show count threshold |
| `FIRST_SESSION_SCORE_THRESHOLD` | No | 3.5 | Min score for first session success |

#### Frontend

Frontend uses proxy in development and rewrites in production, so no environment variables needed.

For custom API URL:
```bash
# frontend/.env.local
VITE_API_URL=https://your-backend.railway.app
```

---

## Troubleshooting

### Backend won't start

**Error: "Cannot connect to database"**
```bash
# Check PostgreSQL is running
psql postgres -c "SELECT 1"

# Check connection string
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL -c "SELECT 1"
```

**Error: "OpenAI API key invalid"**
```bash
# Check your key is set
echo $OPENAI_API_KEY

# Test the key
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

### Frontend won't connect to backend

**CORS Error**
- Make sure backend is running
- Check `backend/src/server.ts` has CORS enabled
- In production, update CORS whitelist

**API calls failing**
```bash
# Check backend is responding
curl http://localhost:3001/api/health

# Check proxy configuration in vite.config.ts
# Should have:
# proxy: {
#   '/api': {
#     target: 'http://localhost:3001',
#     changeOrigin: true,
#   },
# },
```

### Database issues

**Tables not created**
```bash
cd backend
tsx src/scripts/seed.ts
```

**Need to reset database**
```bash
# WARNING: This deletes all data!
psql $DATABASE_URL <<EOF
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
EOF

# Re-run migrations
tsx src/scripts/seed.ts
```

### OpenAI API errors

**Rate limiting**
- OpenAI has rate limits: 3 RPM (requests per minute) on free tier
- Add delays between requests in processing scripts

**Quota exceeded**
- Check your usage: https://platform.openai.com/usage
- Add payment method or upgrade plan

**Model access denied**
- GPT-4 requires paid account with approved access
- Alternative: Change to `gpt-3.5-turbo` in `backend/src/services/aiService.ts`

---

## Development Workflow

### Making Changes

1. **Backend changes**:
   ```bash
   cd backend
   # Edit files
   # Server auto-reloads in dev mode
   ```

2. **Frontend changes**:
   ```bash
   cd frontend
   # Edit files
   # Browser auto-reloads via Vite HMR
   ```

3. **Database schema changes**:
   ```bash
   # Edit backend/src/db/schema.sql
   # Drop and recreate (dev only!)
   psql $DATABASE_URL < backend/src/db/schema.sql
   ```

### Testing

```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm test

# E2E tests (add later)
npm run test:e2e
```

### Code Quality

```bash
# Linting
cd backend && npm run lint
cd frontend && npm run lint

# Type checking
cd backend && npx tsc --noEmit
cd frontend && npx tsc --noEmit

# Formatting
npx prettier --write "**/*.{ts,tsx,js,jsx,json,md}"
```

---

## Next Steps

Once you have the system running:

1. **Explore the Dashboard** (http://localhost:3000)
   - View overview metrics
   - Check tutor list
   - Review coaching opportunities
   - Explore analytics

2. **Test the API**
   - Create a test tutor
   - Add test sessions
   - Process sessions and see AI analysis

3. **Review the Code**
   - Backend services in `backend/src/services/`
   - AI prompts in `backend/src/services/aiService.ts`
   - Frontend pages in `frontend/src/pages/`

4. **Read the Documentation**
   - [README.md](../README.md) - Project overview
   - [COST_ANALYSIS.md](./COST_ANALYSIS.md) - Detailed cost breakdown
   - [ROADMAP.md](./ROADMAP.md) - 90-day implementation plan

5. **Plan Your Deployment**
   - Review cost analysis
   - Set up production infrastructure
   - Configure monitoring
   - Plan rollout strategy

---

## Support

### Common Issues

Check the [Troubleshooting](#troubleshooting) section above.

### Getting Help

- Check existing issues on GitHub
- Review documentation in `/docs`
- Check API documentation: http://localhost:3001/api/health

### Contributing

This is a demo/prototype. For production use:
1. Add comprehensive testing
2. Implement authentication
3. Add monitoring and alerting
4. Set up CI/CD
5. Conduct security audit

---

## Useful Commands

```bash
# Start everything with Docker
docker-compose up -d

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Stop everything
docker-compose down

# Restart a service
docker-compose restart backend

# Run a command in container
docker-compose exec backend npm run seed

# Check database
docker-compose exec postgres psql -U badtutor -d badtutor

# Backup database
docker-compose exec postgres pg_dump -U badtutor badtutor > backup.sql

# Restore database
docker-compose exec -T postgres psql -U badtutor badtutor < backup.sql
```

---

## Production Checklist

Before deploying to production:

- [ ] Environment variables set correctly
- [ ] Database backups configured
- [ ] Monitoring and alerting set up
- [ ] Error tracking (Sentry) configured
- [ ] Rate limiting implemented
- [ ] Authentication enabled
- [ ] HTTPS/SSL configured
- [ ] CORS properly configured
- [ ] Secrets rotated from demo values
- [ ] Load testing completed
- [ ] Documentation reviewed
- [ ] Team trained on system

---

**You're all set!** If you run into issues, check the troubleshooting section or review the documentation.
