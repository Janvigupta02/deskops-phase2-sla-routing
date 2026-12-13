# DeskOps Phase 2 - Team Workspace

## Team Structure & Task Distribution

### 🎯 Project: DeskOps v2.0.0 - SLA Engine and Routing
**Timeline:** 7 Dec 2026 to 7 Jan 2027  
**Client:** Greenfield Facilities (6 properties, ~2,000 units, 60 technicians)

---

## 👥 Team Members & Module Ownership

### Member 1: Backend Lead - SLA Engine
**Module:** SLA Policy Engine  
**Platform Task:** Database Schema & Migrations

**Responsibilities:**
- SLA policy CRUD operations
- Business hours calculation logic
- Holiday calendar integration
- SLA clock pause/resume mechanism

**Module Summary:** "I own the SLA Policy Engine that calculates first-response and resolution targets based on business hours and handles clock pause/resume for tickets on hold."

**Tasks:**
1. Design and implement SLA policy data model
2. Create business hours calculator with holiday support
3. Build SLA clock management (pause/resume)
4. Implement SLA target calculation per property/category/priority

**Platform Task:** Design PostgreSQL schema for SLA tracking and create Prisma migrations

---

### Member 2: Backend Developer - Breach Handling
**Module:** SLA Breach & Escalation System  
**Platform Task:** Job Queue (BullMQ) Setup

**Responsibilities:**
- Warning generation at 75% threshold
- Escalation triggers at 100% breach
- Delayed job scheduling and rescheduling
- Job persistence and reliability

**Module Summary:** "I own the Breach & Escalation System that monitors SLA progress, sends warnings at 75%, triggers escalations at 100%, and reschedules jobs dynamically when tickets change."

**Tasks:**
1. Implement warning system (75% threshold)
2. Build escalation mechanism (100% breach)
3. Create delayed job scheduler with BullMQ
4. Handle job rescheduling on ticket updates

**Platform Task:** Set up BullMQ with Redis, ensure graceful shutdown and no job loss

---

### Member 3: Backend Developer - Routing Engine
**Module:** Ticket Routing & Assignment  
**Platform Task:** Redis Caching Layer

**Responsibilities:**
- Routing rules engine (JSON-based)
- Rule evaluation in order
- Dry-run testing interface
- Round-robin and least-loaded strategies

**Module Summary:** "I own the Routing Engine that evaluates JSON-based rules in order and assigns tickets using round-robin or least-loaded strategies with a dry-run tester."

**Tasks:**
1. Design routing rules JSON schema
2. Build rule evaluation engine with ordered precedence
3. Implement round-robin assignment strategy
4. Implement least-loaded assignment strategy
5. Create dry-run testing endpoint

**Platform Task:** Implement Redis caching for technician availability and workload tracking

---

### Member 4: Frontend Lead - SLA Dashboard
**Module:** SLA Monitoring Dashboard  
**Platform Task:** Socket.io Real-time Updates

**Responsibilities:**
- SLA status visualization
- Real-time breach warnings display
- Escalation notifications UI
- Property/category/priority filters

**Module Summary:** "I own the SLA Dashboard that displays real-time ticket SLA status, breach warnings, and escalations with filtering by property, category, and priority."

**Tasks:**
1. Design SLA dashboard layout and components
2. Build real-time SLA status indicators
3. Implement breach warning notifications UI
4. Create escalation alerts display
5. Add property/category/priority filters

**Platform Task:** Integrate Socket.io for real-time SLA updates and push notifications

---

### Member 5: Full-stack Developer - Satisfaction Survey
**Module:** Customer Satisfaction Survey System  
**Platform Task:** Docker & CI/CD Pipeline

**Responsibilities:**
- Survey trigger on ticket resolution
- Signed, single-use rating link generation
- Survey response collection and storage
- After-hours paging implementation (change request)

**Module Summary:** "I own the Satisfaction Survey System that sends secure, single-use rating links on ticket resolution and implements after-hours paging for urgent tickets."

**Tasks:**
1. Build survey trigger on ticket resolution
2. Implement signed token generation for rating links
3. Create survey response API and storage
4. Design survey feedback UI
5. **Change Request:** Implement after-hours urgent ticket paging (22:00-07:00)

**Platform Task:** Set up Docker composition and GitHub Actions CI/CD pipeline

---

## 📋 GitHub Projects Board Structure

### Column 1: Backlog
- All unstarted tasks

### Column 2: In Progress  
- Currently being worked on

### Column 3: Code Review
- PRs awaiting review

### Column 4: Testing
- In QA/testing phase

### Column 5: Done
- Completed and merged

---

## 🎯 Cross-cutting Platform Tasks

### Database & Migrations (Member 1)
**Acceptance Criteria:**
- Prisma schema includes all SLA, routing, and survey tables
- Migrations run successfully on fresh database
- Rollback migrations available
- Seed data for testing included

**Test Note:** Run migrations on clean PostgreSQL instance, verify all tables created, test rollback, seed test data

---

### Job Queue - BullMQ (Member 2)
**Acceptance Criteria:**
- BullMQ workers handle SLA warnings and escalations
- Jobs persist through worker restarts
- Graceful shutdown with no job loss
- Job rescheduling on ticket updates works

**Test Note:** Stop worker mid-job, restart, verify job completes. Update ticket status, verify job reschedules correctly.

---

### Redis Caching (Member 3)
**Acceptance Criteria:**
- Technician availability cached with TTL
- Workload metrics cached and updated on assignment
- Cache invalidation on technician status change
- Fallback to DB when cache misses

**Test Note:** Verify cache hit/miss rates, test cache expiry, simulate Redis failure and verify fallback

---

### Socket.io Real-time (Member 4)
**Acceptance Criteria:**
- SLA updates pushed to connected clients in <1s
- Breach warnings delivered in real-time
- Multi-tenant isolation maintained
- Reconnection handling implemented

**Test Note:** Connect multiple clients, trigger SLA events, verify real-time delivery, test reconnection after disconnect

---

### Docker & CI/CD (Member 5)
**Acceptance Criteria:**
- Docker Compose runs full stack locally
- GitHub Actions build and test on every PR
- Deployment to Render automated on main branch merge
- Environment variables properly managed

**Test Note:** Fresh clone → docker-compose up → all services healthy. Create PR → verify CI runs → merge → verify deployment

---

## 🎯 Module-Specific Tasks with Acceptance Criteria

### Module 1: SLA Policy Engine

#### Task 1.1: SLA Policy CRUD API
**Acceptance Criteria:**
- Create, read, update, delete SLA policies
- Policies scoped by property, category, priority
- Validation for business hours format
- API returns proper error codes

**Test Note:** Create policy via API, retrieve and verify, update targets, delete and verify 404

#### Task 1.2: Business Hours Calculator
**Acceptance Criteria:**
- Calculate elapsed business hours between two timestamps
- Respect holiday calendar
- Handle multiple time zones
- Accurate across weekends and holidays

**Test Note:** Test with fake clock across weekend, verify hours calculation, test with holiday, verify timezone handling

#### Task 1.3: SLA Clock Management
**Acceptance Criteria:**
- Clock pauses when ticket status = 'on_hold'
- Clock resumes when status changes from 'on_hold'
- Elapsed time calculated correctly with pauses
- Pause/resume logged in tracking table

**Test Note:** Set ticket on hold, verify clock paused, resume ticket, verify clock continues, check elapsed time calculation

---

### Module 2: SLA Breach & Escalation System

#### Task 2.1: Warning System (75%)
**Acceptance Criteria:**
- Warning job scheduled at 75% of SLA target
- Warning sent via notification service
- Warning logged in database
- Job cancelled if ticket resolved before 75%

**Test Note:** Create ticket, fast-forward clock to 75%, verify warning sent, resolve ticket early, verify warning cancelled

#### Task 2.2: Escalation System (100%)
**Acceptance Criteria:**
- Escalation triggered at 100% SLA breach
- Escalation assigns to manager/senior tech
- Escalation notification sent
- Breach logged with timestamp

**Test Note:** Fast-forward clock to 100%, verify escalation triggered, check assignment updated, verify notification

#### Task 2.3: Job Rescheduling
**Acceptance Criteria:**
- Jobs rescheduled when ticket status changes
- Jobs rescheduled when SLA clock paused/resumed
- Old jobs cancelled when rescheduled
- No duplicate jobs created

**Test Note:** Schedule warning, update ticket, verify new job scheduled and old cancelled, repeat with pause/resume

---

### Module 3: Ticket Routing & Assignment

#### Task 3.1: Routing Rules Engine
**Acceptance Criteria:**
- Rules stored as JSON in database
- Rules evaluated in order (priority-based)
- First matching rule determines assignment
- Unmatched tickets use default routing

**Test Note:** Create rules with different conditions, submit tickets, verify correct rule matched, test priority order

#### Task 3.2: Round-robin Assignment
**Acceptance Criteria:**
- Distributes tickets evenly across team members
- Skips unavailable technicians
- State persists across assignments
- Works per team/skill group

**Test Note:** Assign 10 tickets to 3-member team, verify even distribution, mark one unavailable, verify skipped

#### Task 3.3: Least-loaded Assignment
**Acceptance Criteria:**
- Assigns to technician with fewest open tickets
- Updates load count on assignment
- Considers only available technicians
- Handles tie-breaking consistently

**Test Note:** Create tickets with varying loads, assign new ticket, verify goes to least-loaded tech

#### Task 3.4: Dry-run Tester
**Acceptance Criteria:**
- Test routing without creating actual tickets
- Shows which rule would match
- Shows which technician would be assigned
- Returns full evaluation path

**Test Note:** Submit test ticket data, verify rule evaluation shown, verify no actual ticket created

---

### Module 4: SLA Monitoring Dashboard

#### Task 4.1: SLA Status Component
**Acceptance Criteria:**
- Shows first-response and resolution SLA for each ticket
- Color-coded status (green, yellow, red)
- Shows percentage of time elapsed
- Updates in real-time via Socket.io

**Test Note:** Open dashboard, verify SLA shown, trigger SLA update, verify real-time update without refresh

#### Task 4.2: Breach Warning Display
**Acceptance Criteria:**
- Warning banner appears at 75% threshold
- Shows time remaining until breach
- Dismissible but persists until resolved
- Grouped by property/team

**Test Note:** Trigger 75% warning, verify banner appears, dismiss and reload, verify still shows

#### Task 4.3: Escalation Alerts
**Acceptance Criteria:**
- Real-time alert on escalation
- Shows breached ticket details
- One-click navigation to ticket
- Alert history viewable

**Test Note:** Trigger escalation, verify alert appears immediately, click alert, verify navigates to ticket

#### Task 4.4: Dashboard Filters
**Acceptance Criteria:**
- Filter by property, category, priority
- Filter by SLA status (at risk, breached)
- Filter persists in URL
- Multiple filters work together

**Test Note:** Apply property filter, verify results, add priority filter, verify combined results, copy URL and reload

---

### Module 5: Customer Satisfaction Survey System

#### Task 5.1: Survey Trigger
**Acceptance Criteria:**
- Survey triggered when ticket status = 'resolved'
- Only one survey per ticket
- Survey not sent for internal tickets
- Delay configurable (immediate or scheduled)

**Test Note:** Resolve ticket, verify survey triggered, resolve another ticket, verify survey sent

#### Task 5.2: Signed Rating Link
**Acceptance Criteria:**
- Link contains signed JWT token
- Token valid for single use only
- Token expires after 7 days
- Token includes ticket ID and tenant ID

**Test Note:** Generate link, verify JWT valid, submit rating, verify token invalidated, try reuse and verify rejected

#### Task 5.3: Survey Response API
**Acceptance Criteria:**
- Accept rating (1-5 stars) and optional comment
- Validate token signature and expiry
- Reject reused tokens
- Store response with timestamp

**Test Note:** Submit valid rating, verify stored, submit with expired token, verify rejected, reuse token, verify rejected

#### Task 5.4: After-hours Paging (Change Request)
**Acceptance Criteria:**
- Urgent tickets between 22:00-07:00 trigger page
- Non-urgent tickets queued until business hours
- On-call technician notified immediately
- Page logged in notification history

**Test Note:** Create urgent ticket at 23:00, verify page sent, create non-urgent at 23:00, verify queued, verify queue processes at 09:00

---

## 🧪 Platform Task Acceptance Criteria

### Testing Requirements
- Unit tests: >80% coverage
- Integration tests for all APIs
- E2E tests for critical flows
- Performance tests with K6
- Security scan with ZAP

### Documentation Requirements
- API documentation (OpenAPI/Swagger)
- Setup instructions (README)
- Architecture diagrams
- Deployment guide

---

## 📅 Timeline Checkpoints

- **9 Dec**: Design approved, tasks assigned
- **15 Dec**: Platform tasks complete
- **22 Dec**: Core modules MVP complete
- **29 Dec**: Integration testing
- **5 Jan**: Change request implemented
- **7 Jan**: Release v2.0.0

---

## 🚀 Definition of Done

A task is "Done" when:
1. ✅ Code written and self-reviewed
2. ✅ Unit tests written and passing
3. ✅ Integration tests passing
4. ✅ Code reviewed and approved
5. ✅ Merged to main branch
6. ✅ Deployed to staging
7. ✅ Acceptance criteria verified
8. ✅ Documentation updated

---

**Last Updated:** Setup Phase  
**Board URL:** https://github.com/users/Janvigupta02/projects/[PROJECT_NUMBER]
