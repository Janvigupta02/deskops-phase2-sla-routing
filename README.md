# DeskOps Phase 2 - SLA Engine and Routing

Multi-tenant service desk with SLA management and intelligent ticket routing.

## 🚀 Quick Start

### Prerequisites
- Node.js 22+
- PostgreSQL 14+
- Redis 7+
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/Janvigupta02/deskops-phase2-sla-routing.git
cd deskops-phase2-sla-routing
```

2. **Install dependencies**
```bash
npm install
```

3. **Start services with Docker Compose**
```bash
docker-compose up -d
```

This will start:
- PostgreSQL on port 5432
- Redis on port 6379

4. **Set up database**
```bash
# Copy environment variables
cp .env.example .env

# Generate Prisma Client
npm run db:generate

# Run migrations
npm run db:migrate:deploy

# Seed sample data
npm run db:seed
```

5. **Start the SLA worker**
```bash
npm run worker
```

## 🧪 Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with UI
```bash
npm run test:ui
```

## 📂 Project Structure

```
deskops-phase2-sla-routing/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── seed.ts                # Sample data seed script
│   └── migrations/            # Database migrations
├── src/
│   ├── sla/
│   │   ├── businessHours.ts   # Business hours calculator
│   │   └── businessHours.test.ts # Tests
│   └── worker/
│       ├── redis.ts           # Redis connection config
│       ├── slaQueue.ts        # BullMQ queue setup
│       ├── slaQueue.test.ts   # Queue tests
│       └── slaWorker.ts       # Job processor
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── docker-compose.yml         # PostgreSQL + Redis
```

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run worker` - Start SLA worker (processes delayed jobs)
- `npm run worker:dev` - Start worker in watch mode
- `npm test` - Run tests once
- `npm run test:watch` - Run tests in watch mode
- `npm run test:ui` - Run tests with UI
- `npm run db:migrate` - Run database migrations (dev)
- `npm run db:migrate:deploy` - Run migrations (production)
- `npm run db:seed` - Seed database with sample data
- `npm run db:studio` - Open Prisma Studio
- `npm run db:generate` - Generate Prisma Client

## 🏗️ Database Schema

### Holiday Table
Stores public holidays and property-specific holidays for SLA calculations.

**Fields:**
- `id` - Unique identifier
- `date` - Holiday date
- `name` - Holiday name
- `description` - Optional description
- `property_id` - Property scope (null for tenant-wide)
- `tenant_id` - Tenant identifier
- `is_sample` - Flag for sample/seed data
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### Sample Data
Run `npm run db:seed` to populate:
- 1 sample property (Greenfield Plaza)
- 4 sample holidays (Christmas, New Year's, etc.)
- 3 SLA policies (urgent, high, normal priorities)

## 📊 Business Hours Calculation

The SLA engine calculates business hours respecting:
- **Business hours:** 9 AM - 5 PM UTC
- **Weekends:** Saturday and Sunday are skipped
- **Holidays:** Public holidays from the database are skipped

### Example Usage

```typescript
import { calculateDueTime, addBusinessHours } from './src/sla/businessHours';

// Calculate due time for a ticket raised outside business hours
const startTime = new Date('2026-12-18T22:00:00Z'); // Friday 10 PM
const holidays = ['2026-12-25']; // Christmas
const dueTime = calculateDueTime(startTime, 4, holidays);
// Returns: Monday 1 PM (skips weekend, normalizes to 9 AM Monday, adds 4 hours)

// Add business hours to an existing time
const current = new Date('2026-12-21T10:00:00Z'); // Monday 10 AM
const deadline = addBusinessHours(current, 20, holidays);
// Returns: Wednesday 2 PM (20 business hours later)
```

## 🔄 SLA Job Queue (BullMQ)

The system uses BullMQ with Redis for delayed job scheduling.

### How It Works

1. **When a ticket is created** with an SLA target:
   - Two delayed jobs are scheduled in Redis
   - **Warning job** at 75% of SLA time
   - **Escalation job** at 100% of SLA time (breach)

2. **Job Processing**:
   - Each job re-checks ticket state before acting
   - If ticket is resolved, job exits without action
   - If ticket is still open, warning/escalation triggers

3. **Job Reliability**:
   - Jobs persist in Redis (survives worker restarts)
   - Automatic retry with exponential backoff (3 attempts)
   - Failed jobs preserved for debugging

### SLA Clock Pause/Resume

**Automatic pause when ticket goes on-hold:**
```typescript
// When ticket status changes to 'on-hold'
await handleTicketStatusChange(ticketId, 'on-hold', 'open');
// SLA clock pauses - no time accumulates
```

**Automatic resume when ticket leaves on-hold:**
```typescript
// When ticket status changes from 'on-hold' to any other status
await handleTicketStatusChange(ticketId, 'in-progress', 'on-hold');
// SLA clock resumes - time starts accumulating again
```

**Key Features:**
- ⏸️  Time does NOT accumulate while ticket is on-hold
- ▶️  Time resumes accumulating after leaving on-hold
- 📊 Paused time is excluded from SLA calculations
- 🔄 Supports multiple pause/resume cycles
- ⏱️  Accurate time remaining after any number of pauses

### Example Usage

```typescript
import { scheduleSlaTasks, cancelSlaJobs } from './src/worker/slaQueue';

// Schedule SLA jobs for a new ticket
const { warningJob, escalationJob } = await scheduleSlaTasks(
  'ticket-123',      // ticketId
  'tenant-001',      // tenantId
  targetTime,        // ISO timestamp
  60                 // SLA minutes
);

// Cancel all SLA jobs when ticket is resolved
await cancelSlaJobs('ticket-123');
```

### Running the Worker

```bash
# Development mode (auto-reload)
npm run worker:dev

# Production mode
npm run worker
```

### Job States

- **Delayed**: Job scheduled, waiting for delay to expire
- **Active**: Job currently being processed
- **Completed**: Job finished successfully
- **Failed**: Job failed after all retries

## ✅ Test Coverage

Current tests verify:

### Business Hours Calendar
- ✅ Weekend skipping (Saturday/Sunday)
- ✅ Holiday skipping
- ✅ Tickets raised outside business hours
- ✅ Tickets raised before business hours
- ✅ Multiple days of business hours calculation

### SLA Queue (BullMQ)
- ✅ Delayed job creation and state verification
- ✅ Two jobs (75% warning, 100% escalation) scheduled per ticket
- ✅ Jobs exit without action when ticket is resolved
- ✅ Job retry with exponential backoff on failure
- ✅ Job cancellation when ticket resolved
- ✅ Multiple tickets with separate job schedules
- ✅ Job priority (warning > escalation)

### SLA Clock Pause/Resume
- ✅ Clock does not move while ticket is on-hold
- ✅ Clock resumes after leaving on-hold state
- ✅ Multiple pause/resume cycles supported
- ✅ Paused time excluded from SLA calculation
- ✅ Time remaining calculated correctly after resume
- ✅ Automatic pause/resume on status change

Run `npm test` to verify all tests pass.

## 🎯 Phase 2 Features

### Completed
- ✅ Business hours calendar with holiday table
- ✅ Weekend and holiday tests passing
- ✅ Database schema and migrations
- ✅ Seed data with sample flag
- ✅ BullMQ job queue with delayed jobs
- ✅ Warning jobs at 75% threshold
- ✅ Escalation jobs at 100% threshold
- ✅ Job state re-checking before action
- ✅ Job retry with exponential backoff
- ✅ Graceful shutdown (no job loss)
- ✅ SLA clock pause on on-hold state
- ✅ SLA clock resume on leaving on-hold
- ✅ Multiple pause/resume cycles supported

### In Progress
- SLA Policy CRUD API
- Breach handling (75% warning, 100% escalation)
- Routing rules engine
- Assignment strategies (round-robin, least-loaded)
- Customer satisfaction survey
- After-hours paging

## 🔗 Related Documentation

- [Release Notes](./RELEASE_NOTES.md)
- [Team Workspace](./TEAM_WORKSPACE.md)
- [GitHub Projects Setup](./GITHUB_PROJECTS_SETUP.md)
- [Design Document](./design.md)
- [NFR Documentation](./NFR%20Documention)

## 📝 License

MIT
