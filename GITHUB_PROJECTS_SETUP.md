# GitHub Projects Board Setup Guide

## 🎯 Board Configuration for DeskOps Phase 2

### Step 1: Create GitHub Project
1. Go to: https://github.com/Janvigupta02/deskops-phase2-sla-routing
2. Click **Projects** tab
3. Click **New Project**
4. Choose **Board** layout
5. Name: "DeskOps Phase 2 - SLA & Routing"

### Step 2: Configure Columns
Create these columns in order:
1. 📋 **Backlog**
2. 🏗️ **In Progress**
3. 👀 **Code Review**
4. 🧪 **Testing**
5. ✅ **Done**

---

## 📝 Issue Templates for Each Member

### 🔵 Member 1: Backend Lead - SLA Engine

#### Issue 1.1: SLA Policy CRUD API
```markdown
## Module: SLA Policy Engine
**Owner:** Member 1 (Backend Lead)

### Description
Build CRUD API for SLA policies scoped by property, category, and priority.

### Acceptance Criteria
- [ ] Create SLA policy endpoint (`POST /api/sla-policies`)
- [ ] Read SLA policies endpoint (`GET /api/sla-policies`)
- [ ] Update SLA policy endpoint (`PUT /api/sla-policies/:id`)
- [ ] Delete SLA policy endpoint (`DELETE /api/sla-policies/:id`)
- [ ] Policies scoped by property, category, priority
- [ ] Validation for business hours format (HH:MM)
- [ ] API returns proper error codes (400, 404, 500)
- [ ] Multi-tenant isolation enforced

### Test Note
Create policy via POST, verify via GET, update targets, delete and verify 404 response. Test tenant isolation by attempting cross-tenant access.

### Technical Notes
- Use Prisma for database operations
- Validate time format: `^([0-1][0-9]|2[0-3]):[0-5][0-9]$`
- Return 400 for invalid data, 404 for not found, 500 for server errors

**Labels:** `backend`, `sla-engine`, `api`
**Estimate:** 5 points
```

#### Issue 1.2: Business Hours Calculator
```markdown
## Module: SLA Policy Engine
**Owner:** Member 1 (Backend Lead)

### Description
Build business hours calculator that respects holidays and weekends.

### Acceptance Criteria
- [ ] Calculate elapsed business hours between two timestamps
- [ ] Respect holiday calendar from database
- [ ] Skip weekends in calculation
- [ ] Handle multiple time zones correctly
- [ ] Accurate across month/year boundaries
- [ ] Performance: <10ms for 30-day span

### Test Note
Use fake clock to test across weekend, verify hours calculation accurate. Test with holiday, verify skipped. Test timezone handling with UTC and local times.

### Technical Notes
- Use `date-fns` or `dayjs` for date manipulation
- Store holidays in `holiday_calendars` table
- Cache holiday calendar for performance

**Labels:** `backend`, `sla-engine`, `core-logic`
**Estimate:** 8 points
```

#### Issue 1.3: Database Schema & Migrations (Platform Task)
```markdown
## Platform Task: Database Schema
**Owner:** Member 1 (Backend Lead)

### Description
Design PostgreSQL schema for all Phase 2 features and create Prisma migrations.

### Acceptance Criteria
- [ ] Schema includes: `sla_policies`, `sla_tracking`, `routing_rules`, `assignment_logs`, `satisfaction_surveys`, `holiday_calendars`
- [ ] All foreign keys properly defined
- [ ] Indexes on frequently queried fields
- [ ] Migrations run successfully on fresh database
- [ ] Rollback migrations available
- [ ] Seed data script for development

### Test Note
Run migrations on clean PostgreSQL instance, verify all tables created with correct columns and indexes. Test rollback. Run seed script and verify test data.

### Technical Notes
- Use Prisma migrate: `npx prisma migrate dev`
- Add indexes for: tenant_id, property_id, ticket_id, created_at
- Seed data should include 2-3 properties, SLA policies, holidays

**Labels:** `platform`, `database`, `prisma`
**Estimate:** 8 points
```

---

### 🟢 Member 2: Backend Developer - Breach Handling

#### Issue 2.1: Warning System at 75%
```markdown
## Module: SLA Breach & Escalation
**Owner:** Member 2 (Backend Developer)

### Description
Implement warning system that triggers at 75% of SLA target.

### Acceptance Criteria
- [ ] Warning job scheduled at 75% of SLA target time
- [ ] Warning sent via notification service
- [ ] Warning logged in `sla_tracking` table
- [ ] Job cancelled if ticket resolved before 75%
- [ ] Job cancelled if ticket put on hold
- [ ] Multiple warnings if SLA targets updated

### Test Note
Create ticket, fast-forward fake clock to 75%, verify warning sent and logged. Resolve ticket early, verify warning job cancelled and not sent.

### Technical Notes
- Use BullMQ delayed jobs
- Calculate 75% time: `target_time * 0.75`
- Send notification via notification service (email/webhook)

**Labels:** `backend`, `breach-handling`, `notifications`
**Estimate:** 8 points
```

#### Issue 2.2: Escalation System at 100%
```markdown
## Module: SLA Breach & Escalation
**Owner:** Member 2 (Backend Developer)

### Description
Implement escalation triggers when SLA breaches (100%).

### Acceptance Criteria
- [ ] Escalation job triggered at 100% SLA breach
- [ ] Ticket re-assigned to manager/senior tech
- [ ] Escalation notification sent
- [ ] Breach timestamp logged in database
- [ ] Escalation visible in ticket history
- [ ] Metrics tracked for reporting

### Test Note
Fast-forward clock to 100%, verify escalation triggered immediately. Check ticket assignment updated to manager. Verify notification sent. Confirm breach logged with accurate timestamp.

### Technical Notes
- Get escalation assignee from routing rules or team config
- Log to `assignment_logs` table
- Update ticket status to `escalated`

**Labels:** `backend`, `breach-handling`, `escalation`
**Estimate:** 8 points
```

#### Issue 2.3: BullMQ Job Queue Setup (Platform Task)
```markdown
## Platform Task: Job Queue with BullMQ
**Owner:** Member 2 (Backend Developer)

### Description
Set up BullMQ with Redis for delayed job scheduling with reliability.

### Acceptance Criteria
- [ ] BullMQ workers handle SLA warnings and escalations
- [ ] Jobs persist through worker restarts (Redis persistence)
- [ ] Graceful shutdown: no job loss mid-processing
- [ ] Job rescheduling on ticket updates works correctly
- [ ] Dead-letter queue for failed jobs
- [ ] Monitoring dashboard (Bull Board)

### Test Note
Schedule jobs, stop worker mid-job, restart worker, verify job completes. Update ticket status, verify new jobs scheduled and old cancelled. Simulate Redis failure and recovery.

### Technical Notes
- Use Redis with AOF persistence
- Implement graceful shutdown with `SIGTERM` handler
- Job retry: 3 attempts with exponential backoff
- Install `@bull-board/express` for monitoring

**Labels:** `platform`, `queue`, `redis`
**Estimate:** 10 points
```

---

### 🟠 Member 3: Backend Developer - Routing Engine

#### Issue 3.1: Routing Rules Engine
```markdown
## Module: Ticket Routing & Assignment
**Owner:** Member 3 (Backend Developer)

### Description
Build JSON-based routing rules engine with ordered evaluation.

### Acceptance Criteria
- [ ] Rules stored as JSON in `routing_rules` table
- [ ] Rules evaluated in order by priority
- [ ] First matching rule determines assignment
- [ ] Unmatched tickets use default routing
- [ ] Conditions support: property, category, priority, keywords
- [ ] Actions support: assign_to_team, assign_to_tech, set_priority

### Test Note
Create 3 rules with different priorities. Submit tickets matching different rules. Verify correct rule matched based on priority order. Submit ticket matching no rules, verify default routing applied.

### Technical Notes
- JSON schema for rules:
```json
{
  "priority": 1,
  "conditions": {
    "property_id": "uuid",
    "category": "maintenance",
    "priority": "urgent"
  },
  "actions": {
    "assign_to_team": "team_id"
  }
}
```

**Labels:** `backend`, `routing`, `rules-engine`
**Estimate:** 10 points
```

#### Issue 3.2: Assignment Strategies
```markdown
## Module: Ticket Routing & Assignment
**Owner:** Member 3 (Backend Developer)

### Description
Implement round-robin and least-loaded assignment strategies.

### Acceptance Criteria
- [ ] Round-robin: distributes evenly across team members
- [ ] Round-robin: skips unavailable technicians
- [ ] Round-robin: state persists in Redis
- [ ] Least-loaded: assigns to tech with fewest open tickets
- [ ] Least-loaded: considers only available techs
- [ ] Least-loaded: handles tie-breaking consistently
- [ ] Strategy configurable per team

### Test Note
**Round-robin:** Assign 10 tickets to 3-member team, verify each gets 3-4 tickets. Mark one unavailable, assign 3 more, verify skipped.
**Least-loaded:** Create varying loads (Tech A: 5, Tech B: 2, Tech C: 7), assign new ticket, verify goes to Tech B.

### Technical Notes
- Store round-robin state in Redis: `rr:team:{team_id}:index`
- Query open ticket count: `SELECT COUNT(*) FROM tickets WHERE assignee_id = ? AND status != 'closed'`

**Labels:** `backend`, `routing`, `assignment`
**Estimate:** 10 points
```

#### Issue 3.3: Redis Caching Layer (Platform Task)
```markdown
## Platform Task: Redis Caching
**Owner:** Member 3 (Backend Developer)

### Description
Implement Redis caching for technician availability and workload metrics.

### Acceptance Criteria
- [ ] Technician availability cached with 5-minute TTL
- [ ] Workload metrics (open ticket count) cached
- [ ] Cache invalidation on technician status change
- [ ] Cache invalidation on ticket assignment/closure
- [ ] Fallback to database when cache misses
- [ ] Cache hit rate >80% monitored

### Test Note
Query technician availability, verify cached. Update availability, verify cache invalidated. Query workload, verify cached. Assign ticket, verify workload cache updated. Simulate Redis failure, verify fallback to DB.

### Technical Notes
- Cache keys: `tech:{id}:availability`, `tech:{id}:workload`
- TTL: 300 seconds (5 minutes)
- Use Redis `SETEX` for automatic expiry
- Monitor with `INFO stats` command

**Labels:** `platform`, `cache`, `redis`
**Estimate:** 8 points
```

---

### 🔴 Member 4: Frontend Lead - SLA Dashboard

#### Issue 4.1: SLA Status Component
```markdown
## Module: SLA Monitoring Dashboard
**Owner:** Member 4 (Frontend Lead)

### Description
Build real-time SLA status component for ticket dashboard.

### Acceptance Criteria
- [ ] Shows first-response and resolution SLA for each ticket
- [ ] Color-coded status: green (<50%), yellow (50-75%), orange (75-100%), red (>100%)
- [ ] Shows percentage of time elapsed
- [ ] Shows time remaining until breach
- [ ] Updates in real-time via Socket.io
- [ ] Responsive design (mobile-friendly)

### Test Note
Open dashboard, verify SLA shown for all tickets with correct colors. Trigger SLA update via backend, verify dashboard updates in real-time without page refresh. Test on mobile viewport.

### Technical Notes
- Use React components with Socket.io client
- Color thresholds: `<50%: green`, `50-75%: yellow`, `75-100%: orange`, `>100%: red`
- Format time remaining: "2h 30m" or "30m" or "< 5m"

**Labels:** `frontend`, `dashboard`, `realtime`
**Estimate:** 10 points
```

#### Issue 4.2: Breach Warning & Escalation Alerts
```markdown
## Module: SLA Monitoring Dashboard
**Owner:** Member 4 (Frontend Lead)

### Description
Build UI for breach warnings and escalation alerts.

### Acceptance Criteria
- [ ] Warning banner appears at 75% threshold
- [ ] Shows time remaining until breach
- [ ] Dismissible but persists until ticket resolved
- [ ] Real-time escalation alert on breach
- [ ] Shows breached ticket details in alert
- [ ] One-click navigation to ticket from alert
- [ ] Alert history viewable in notification center

### Test Note
Trigger 75% warning via test API, verify banner appears. Dismiss and reload page, verify banner still shows. Trigger escalation, verify alert appears immediately with toast/modal. Click alert, verify navigates to ticket detail.

### Technical Notes
- Use toast library (react-toastify or similar)
- Persist dismissed warnings in localStorage
- Socket.io events: `sla:warning`, `sla:breach`

**Labels:** `frontend`, `dashboard`, `notifications`
**Estimate:** 10 points
```

#### Issue 4.3: Socket.io Real-time Updates (Platform Task)
```markdown
## Platform Task: Real-time Updates
**Owner:** Member 4 (Frontend Lead)

### Description
Integrate Socket.io for real-time SLA updates and notifications.

### Acceptance Criteria
- [ ] SLA updates pushed to connected clients in <1 second
- [ ] Breach warnings delivered in real-time
- [ ] Multi-tenant isolation maintained (rooms per tenant)
- [ ] Reconnection handling with exponential backoff
- [ ] Authentication via JWT token
- [ ] Events: `sla:update`, `sla:warning`, `sla:breach`, `ticket:assigned`

### Test Note
Connect multiple clients (different tabs), trigger SLA event, verify all receive in <1s. Test tenant isolation: Client A (tenant 1) should not receive Client B (tenant 2) events. Disconnect client, reconnect, verify events resume.

### Technical Notes
- Server: `io.to(`tenant:${tenantId}`).emit('sla:update', data)`
- Client: Join room on connect: `socket.emit('join', { tenantId })`
- Auth middleware: verify JWT before allowing connection

**Labels:** `platform`, `realtime`, `socket.io`
**Estimate:** 10 points
```

---

### 🟣 Member 5: Full-stack Developer - Satisfaction Survey

#### Issue 5.1: Survey Trigger & Link Generation
```markdown
## Module: Customer Satisfaction Survey
**Owner:** Member 5 (Full-stack Developer)

### Description
Build survey trigger system that sends rating links on ticket resolution.

### Acceptance Criteria
- [ ] Survey triggered when ticket status changes to 'resolved'
- [ ] Only one survey per ticket (idempotent)
- [ ] Survey not sent for internal tickets
- [ ] Signed JWT token generated for rating link
- [ ] Token valid for single use only
- [ ] Token expires after 7 days (168 hours)
- [ ] Email sent with survey link

### Test Note
Resolve ticket, verify survey triggered and email sent. Resolve same ticket again, verify no duplicate survey. Mark ticket as internal, resolve, verify no survey sent. Generate link, verify JWT contains ticket_id and tenant_id.

### Technical Notes
- JWT payload: `{ ticket_id, tenant_id, exp, jti }`
- Store `jti` (JWT ID) in database to track single-use
- Link format: `https://app.example.com/survey/{token}`
- Use `nodemailer` or SendGrid for emails

**Labels:** `fullstack`, `survey`, `backend`
**Estimate:** 10 points
```

#### Issue 5.2: Survey Response API & UI
```markdown
## Module: Customer Satisfaction Survey
**Owner:** Member 5 (Full-stack Developer)

### Description
Build survey response collection API and simple rating UI.

### Acceptance Criteria
- [ ] API accepts rating (1-5 stars) and optional comment
- [ ] Validates JWT signature and expiry
- [ ] Rejects reused tokens (checks `jti` in database)
- [ ] Stores response with timestamp in `satisfaction_surveys`
- [ ] Simple mobile-friendly rating UI (star rating + textarea)
- [ ] Thank you page after submission
- [ ] Error handling for expired/invalid tokens

### Test Note
Submit valid rating, verify stored in database. Submit with expired token, verify 401 error. Reuse token (submit twice), verify second attempt rejected with 403. Test UI on mobile device.

### Technical Notes
- Endpoint: `POST /api/survey/submit`
- Request: `{ token, rating, comment }`
- Verify JWT: `jwt.verify(token, SECRET)`
- Mark token used: `INSERT INTO used_tokens (jti) VALUES (?)`

**Labels:** `fullstack`, `survey`, `api`, `frontend`
**Estimate:** 10 points
```

#### Issue 5.3: After-hours Urgent Paging (Change Request)
```markdown
## Module: After-hours Paging
**Owner:** Member 5 (Full-stack Developer)

### Description
Implement urgent ticket paging for after-hours (22:00-07:00).

### Acceptance Criteria
- [ ] Urgent tickets created between 22:00-07:00 trigger immediate page
- [ ] Non-urgent tickets created after-hours are queued
- [ ] Queued tickets processed at 09:00 (business hours start)
- [ ] On-call technician identified from schedule
- [ ] Page sent via SMS/webhook to on-call tech
- [ ] Page logged in notification history
- [ ] Configuration for after-hours window (22:00-07:00)

### Test Note
Create urgent ticket at 23:00 (fake clock), verify page sent immediately to on-call tech. Create non-urgent ticket at 23:00, verify queued. Fast-forward to 09:00, verify queued ticket processed via normal routing.

### Technical Notes
- Check time: `const hour = new Date().getHours()`
- After-hours: `hour >= 22 || hour < 7`
- Get on-call tech from `on_call_schedule` table
- Use Twilio or PagerDuty for paging

**Labels:** `fullstack`, `change-request`, `critical`
**Estimate:** 13 points
```

#### Issue 5.4: Docker & CI/CD Pipeline (Platform Task)
```markdown
## Platform Task: Docker & CI/CD
**Owner:** Member 5 (Full-stack Developer)

### Description
Set up Docker Compose for local development and GitHub Actions for CI/CD.

### Acceptance Criteria
- [ ] Docker Compose runs full stack: frontend, backend, PostgreSQL, Redis
- [ ] Single command startup: `docker-compose up`
- [ ] GitHub Actions runs on every PR: lint, test, build
- [ ] Automated deployment to Render on main branch merge
- [ ] Environment variables managed via GitHub Secrets
- [ ] Health checks for all services

### Test Note
Fresh repository clone → `docker-compose up` → all services healthy → access app at http://localhost:3000. Create PR → verify CI runs linting and tests → merge → verify deployment to staging.

### Technical Notes
- Services: `frontend`, `backend`, `postgres`, `redis`, `worker`
- GitHub Actions workflows:
  - `.github/workflows/ci.yml` - Run on PR
  - `.github/workflows/deploy.yml` - Run on main merge
- Render deployment via `render.yaml`

**Labels:** `platform`, `devops`, `docker`, `ci-cd`
**Estimate:** 13 points
```

---

## 🎯 Summary: Module & Platform Task per Member

| Member | Module | Platform Task |
|--------|--------|---------------|
| **Member 1** | SLA Policy Engine | Database Schema & Migrations |
| **Member 2** | SLA Breach & Escalation | BullMQ Job Queue Setup |
| **Member 3** | Ticket Routing & Assignment | Redis Caching Layer |
| **Member 4** | SLA Monitoring Dashboard | Socket.io Real-time Updates |
| **Member 5** | Customer Satisfaction Survey | Docker & CI/CD Pipeline |

---

## 📊 Story Points Total

| Member | Module Points | Platform Points | Total |
|--------|---------------|-----------------|-------|
| Member 1 | 13 | 8 | 21 |
| Member 2 | 16 | 10 | 26 |
| Member 3 | 20 | 8 | 28 |
| Member 4 | 20 | 10 | 30 |
| Member 5 | 33 | 13 | 46 |

**Total Story Points:** 151

---

## 🏷️ Label System

- `backend` - Backend API work
- `frontend` - Frontend UI work
- `fullstack` - Both frontend and backend
- `platform` - Infrastructure/DevOps
- `sla-engine` - SLA calculation logic
- `breach-handling` - Warning/escalation
- `routing` - Routing and assignment
- `dashboard` - UI dashboard
- `survey` - Satisfaction survey
- `change-request` - Change request implementation
- `critical` - High priority
- `database` - Database schema
- `api` - REST API endpoints
- `realtime` - Socket.io/WebSocket
- `notifications` - Email/SMS/push

---

## ✅ Board Creation Checklist

- [ ] Create GitHub Project board
- [ ] Add 5 columns: Backlog, In Progress, Code Review, Testing, Done
- [ ] Create all issues from this document
- [ ] Assign issues to team members
- [ ] Add labels to all issues
- [ ] Set story point estimates (custom field)
- [ ] Link issues to milestones (9 Dec, 15 Dec, 22 Dec, 29 Dec, 5 Jan, 7 Jan)
- [ ] Add acceptance criteria to each issue
- [ ] Add test notes to each issue

---

**Next Step:** Copy each issue template above into GitHub Issues, assign to members, and add to the project board.
