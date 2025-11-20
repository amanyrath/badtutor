import { query, getClient } from '../db/connection';
import { readFileSync } from 'fs';
import { join } from 'path';

async function seed() {
  const client = await getClient();

  try {
    await client.query('BEGIN');

    console.log('🌱 Seeding database...');

    // Read and execute schema
    const schema = readFileSync(join(__dirname, '../db/schema.sql'), 'utf-8');
    await client.query(schema);
    console.log('✅ Schema created');

    // Create sample tutors
    const tutors = [
      { external_id: 'T001', name: 'Alice Johnson', email: 'alice@example.com' },
      { external_id: 'T002', name: 'Bob Smith', email: 'bob@example.com' },
      { external_id: 'T003', name: 'Carol Williams', email: 'carol@example.com' },
      { external_id: 'T004', name: 'David Brown', email: 'david@example.com' },
      { external_id: 'T005', name: 'Emma Davis', email: 'emma@example.com' },
      { external_id: 'T006', name: 'Frank Miller', email: 'frank@example.com' },
      { external_id: 'T007', name: 'Grace Wilson', email: 'grace@example.com' },
      { external_id: 'T008', name: 'Henry Moore', email: 'henry@example.com' },
    ];

    const tutorIds: number[] = [];

    for (const tutor of tutors) {
      const result = await client.query(
        'INSERT INTO tutors (external_id, name, email, status) VALUES ($1, $2, $3, $4) RETURNING id',
        [tutor.external_id, tutor.name, tutor.email, 'active']
      );
      tutorIds.push(result.rows[0].id);

      // Create initial metrics for each tutor
      await client.query(
        'INSERT INTO tutor_metrics (tutor_id) VALUES ($1)',
        [result.rows[0].id]
      );
    }

    console.log(`✅ Created ${tutors.length} tutors`);

    // Create sample sessions with varying patterns
    const subjects = ['Math', 'Science', 'English', 'History', 'Spanish', 'Physics', 'Chemistry'];
    const now = new Date();
    let sessionCount = 0;

    for (let tutorIdx = 0; tutorIdx < tutorIds.length; tutorIdx++) {
      const tutorId = tutorIds[tutorIdx];
      const numSessions = Math.floor(Math.random() * 15) + 5; // 5-20 sessions per tutor

      for (let i = 0; i < numSessions; i++) {
        const daysAgo = Math.floor(Math.random() * 60); // Sessions in last 60 days
        const scheduledAt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

        // Determine session status with some patterns
        let status: string;
        let rating: number | null = null;
        let duration: number | null = null;
        let actualStart: Date | null = null;
        let actualEnd: Date | null = null;

        // Simulate different tutor behaviors
        const random = Math.random();

        // Tutor 0-1: Good tutors (mostly completed, high ratings)
        if (tutorIdx < 2) {
          if (random < 0.9) {
            status = 'completed';
            rating = Math.random() < 0.8 ? 5 : 4;
            duration = 50 + Math.floor(Math.random() * 20);
            actualStart = scheduledAt;
            actualEnd = new Date(scheduledAt.getTime() + duration * 60 * 1000);
          } else {
            status = 'rescheduled';
          }
        }
        // Tutor 2-3: At-risk tutors (poor first sessions, low ratings)
        else if (tutorIdx < 4) {
          if (random < 0.7) {
            status = 'completed';
            rating = Math.random() < 0.4 ? (Math.random() < 0.5 ? 2 : 3) : 4;
            duration = 40 + Math.floor(Math.random() * 30);
            actualStart = new Date(scheduledAt.getTime() + (Math.random() < 0.3 ? 10 : 0) * 60 * 1000); // 30% late
            actualEnd = new Date(actualStart.getTime() + duration * 60 * 1000);
          } else if (random < 0.85) {
            status = 'rescheduled';
          } else {
            status = 'no_show';
          }
        }
        // Tutor 4-5: High reschedule rate
        else if (tutorIdx < 6) {
          if (random < 0.5) {
            status = 'rescheduled';
          } else if (random < 0.85) {
            status = 'completed';
            rating = Math.random() < 0.6 ? 4 : 3;
            duration = 45 + Math.floor(Math.random() * 25);
            actualStart = scheduledAt;
            actualEnd = new Date(scheduledAt.getTime() + duration * 60 * 1000);
          } else {
            status = 'cancelled';
          }
        }
        // Tutor 6-7: No-show risks
        else {
          if (random < 0.3) {
            status = 'no_show';
          } else if (random < 0.65) {
            status = 'completed';
            rating = Math.random() < 0.5 ? 3 : 4;
            duration = 50 + Math.floor(Math.random() * 20);
            actualStart = scheduledAt;
            actualEnd = new Date(scheduledAt.getTime() + duration * 60 * 1000);
          } else {
            status = 'rescheduled';
          }
        }

        const isFirstSession = i === 0; // First session for this tutor
        const studentFeedback = rating && rating <= 3
          ? 'Session could have been better. Tutor seemed unprepared.'
          : rating && rating >= 4
          ? 'Great session! Very helpful and clear explanations.'
          : null;

        const tutorNotes = status === 'completed'
          ? 'Covered key concepts. Student engaged and asking good questions.'
          : null;

        await client.query(
          `INSERT INTO sessions (
            external_id, tutor_id, student_id, scheduled_at,
            actual_start_time, actual_end_time, duration_minutes,
            status, is_first_session, rating, student_feedback,
            tutor_notes, subject
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [
            `S${tutorId}-${i}`,
            tutorId,
            `STU${Math.floor(Math.random() * 100)}`,
            scheduledAt,
            actualStart,
            actualEnd,
            duration,
            status,
            isFirstSession,
            rating,
            studentFeedback,
            tutorNotes,
            subjects[Math.floor(Math.random() * subjects.length)],
          ]
        );

        sessionCount++;
      }
    }

    console.log(`✅ Created ${sessionCount} sessions`);

    await client.query('COMMIT');
    console.log('✅ Database seeded successfully!');
    console.log('');
    console.log('🎯 Next steps:');
    console.log('1. Process completed sessions: POST /api/sessions/:id/process');
    console.log('2. View analytics: GET /api/analytics/overview');
    console.log('3. Check coaching opportunities: GET /api/coaching-opportunities');

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    client.release();
    process.exit(0);
  }
}

seed();
