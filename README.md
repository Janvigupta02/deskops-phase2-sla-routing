# DeskOps Phase 2 - SLA Engine and Routing

Multi-tenant service desk with SLA management and intelligent ticket routing.

## 🚀 Quick Start

### Prerequisites
- Node.js 22+
- PostgreSQL 14+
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

3. **Set up database**
```bash
# Create PostgreSQL database
createdb deskops_phase2_test

# Copy environment variables
cp .env.example .env

# Update DATABASE_URL in .env with your PostgreSQL credentials
# DATABASE_URL="postgresql://user:password@localhost:5432/deskops_phase2_test?schema=public"
```

4. **Run migrations**
```bash
npm run db:generate
npm run db:migrate:deploy
```

5. **Seed sample data**
```bash
npm run db:seed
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
│   └── sla/
│       ├── businessHours.ts   # Business hours calculator
│       └── businessHours.test.ts # Tests
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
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

## ✅ Test Coverage

Current tests verify:
- ✅ Weekend skipping (Saturday/Sunday)
- ✅ Holiday skipping
- ✅ Tickets raised outside business hours
- ✅ Tickets raised before business hours
- ✅ Multiple days of business hours calculation

Run `npm test` to verify all tests pass.

## 🎯 Phase 2 Features

### Completed
- ✅ Business hours calendar with holiday table
- ✅ Weekend and holiday tests passing
- ✅ Database schema and migrations
- ✅ Seed data with sample flag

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
