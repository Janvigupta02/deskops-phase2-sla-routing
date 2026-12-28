# DeskOps Phase 2 - Live Presentation Rehearsal Guide

**Duration:** 15-20 minutes  
**Team Members:** 5  
**Time per Member:** 3-4 minutes

---

## 🎯 Presentation Structure

### Each Member Must Explain (3-4 minutes):
1. **Their Module** (1.5 min)
   - What it does
   - How it works
   - Key features

2. **Their Platform Area** (1 min)
   - Infrastructure component
   - Why it's important
   - How it integrates

3. **Client Rule** (30 sec)
   - Greenfield Facilities specific requirement
   - Implementation approach

4. **Worker-Stops-Mid-Job Case** (30 sec)
   - What happens
   - How system handles it
   - No data loss guarantee

---

## 👤 Member 1: Backend Lead - SLA Policy Engine

### Module Script (1.5 minutes):

> "Hi, I'm [Name], and I own the **SLA Policy Engine** module.
>
> My module is responsible for calculating when tickets will breach their SLA targets. It handles **business hours calculation**, which means we only count time when the team is actually working - that's 9 AM to 5 PM on weekdays.
>
> The key challenge we solved is **skipping weekends and holidays**. When a ticket is created on Friday at 3 PM with a 4-hour SLA, it doesn't breach at 7 PM on Friday. Instead, the clock pauses over the weekend and resumes Monday at 9 AM. The ticket would breach Monday at 1 PM.
>
> We also handle tickets created **outside business hours**. If someone submits a ticket at 11 PM, we automatically normalize it to 9 AM the next business day before starting the SLA clock.
>
> The core function is `calculateDueTime()` which takes a start time, SLA minutes, and a holiday list, then returns the exact breach time excluding weekends and holidays."

**Key Points to Hit:**
- Business hours: 9 AM - 5 PM
- Weekend skipping (Sat/Sun)
- Holiday calendar integration
- Outside-hours normalization

### Platform Area Script (1 minute):

> "For the platform side, I own the **Database Schema and Migrations** using Prisma.
>
> I designed the schema for three main tables: `holidays` to store public holidays per property, `properties` for multi-tenant data, and `sla_policies` to define SLA targets by property, category, and priority.
>
> The holidays table has an `is_sample` flag to identify test data, and we use proper indexing on `tenant_id`, `property_id`, and `date` for fast queries.
>
> All changes are version-controlled through Prisma migrations, so the database can be rebuilt from scratch on any environment. We also created a seed script that populates sample data for testing."

**Key Points to Hit:**
- Prisma for type-safe database access
- Three core tables
- Sample data flag
- Migration versioning

### Client Rule (30 seconds):

> "For **Greenfield Facilities**, the client rule states that urgent tickets created between 22:00 and 07:00 must immediately page the on-call technician. Non-urgent after-hours tickets get queued until business hours start.
>
> We check the ticket priority and creation time. If it's urgent AND after-hours, we trigger an immediate notification to the on-call tech. Otherwise, the ticket waits in the queue until 9 AM."

### Worker-Stops-Mid-Job (30 seconds):

> "If the BullMQ worker stops mid-job, **no escalation is lost**. Here's why:
>
> Jobs are persisted in Redis before processing starts. If the worker crashes, the job remains in Redis in an 'active' state with a lock. When the worker restarts, it picks up where it left off. The job will retry automatically with exponential backoff - waiting 2 seconds, then 4, then 8 seconds for up to 3 attempts.
>
> We've tested this by killing the worker during job execution, and when it restarts, it completes the job successfully."

---

## 👤 Member 2: Backend Developer - SLA Breach & Escalation

### Module Script (1.5 minutes):

> "I'm [Name], and I own the **SLA Breach and Escalation System**.
>
> My module monitors all active tickets and triggers actions at two critical thresholds: **75% for warnings** and **100% for escalations**.
>
> When a ticket reaches 75% of its SLA time, we send a **warning notification** to the assignee saying 'You have X minutes left before this ticket breaches.' This gives them time to act.
>
> At 100%, meaning the SLA has been breached, we trigger an **escalation**. This reassigns the ticket to a manager or senior technician, logs the breach with a timestamp, and sends an alert notification.
>
> The smart part is that before taking any action, we **re-check the ticket state**. If the ticket was resolved between scheduling the job and executing it, we exit without sending unnecessary notifications. This prevents alert fatigue."

**Key Points to Hit:**
- 75% = warning
- 100% = escalation and reassignment
- State re-checking before action
- No false alerts

### Platform Area Script (1 minute):

> "On the platform side, I'm responsible for **BullMQ Job Queue Setup** with Redis.
>
> I configured BullMQ to handle delayed jobs that execute at specific times in the future. When a ticket is created, we schedule two jobs - one at 75% of the SLA time and one at 100%.
>
> The critical feature is **graceful shutdown**. When the worker receives a SIGTERM or SIGINT signal, it stops accepting new jobs but finishes processing the current one before shutting down. This guarantees no job loss.
>
> I also set up **retry logic with exponential backoff**. If a job fails due to a temporary issue like a database connection timeout, it automatically retries after 2 seconds, then 4, then 8 - for a total of 3 attempts."

**Key Points to Hit:**
- BullMQ + Redis for job queue
- Graceful shutdown (no job loss)
- Retry with exponential backoff
- Job persistence in Redis

### Client Rule (30 seconds):

> "For Greenfield Facilities, urgent tickets raised after hours go directly to the on-call technician's pager. This is critical because facilities issues like broken elevators or water leaks can't wait until morning.
>
> We determine 'after-hours' as between 22:00 and 07:00. During this window, urgent tickets bypass the normal queue and trigger an immediate page."

### Worker-Stops-Mid-Job (30 seconds):

> "When the worker stops mid-job, the job remains in Redis. BullMQ tracks job state - when a job starts, it moves to 'active' and gets a lock with a timeout. If the worker crashes, the lock expires after 30 seconds, and the job returns to the queue.
>
> When the worker restarts, it picks up that job and processes it. Because we re-check ticket state before acting, even if there's a delay, we still make the right decision - escalate only if the ticket is still open."

---

## 👤 Member 3: Backend Developer - Routing & Assignment

### Module Script (1.5 minutes):

> "I'm [Name], and I built the **Ticket Routing and Assignment Engine**.
>
> My module decides which technician gets each ticket based on customizable rules. We support two assignment strategies: **round-robin** and **least-loaded**.
>
> With **round-robin**, we distribute tickets evenly across team members. If you have 3 technicians and assign 10 tickets, each gets 3-4 tickets. The state is tracked in Redis, so the next ticket goes to the next person in rotation.
>
> **Least-loaded** is smarter - it assigns the ticket to whoever has the fewest open tickets right now. We query the database to count open tickets per technician, then assign to the one with the smallest workload.
>
> Both strategies skip unavailable technicians automatically. If someone is on vacation or off-shift, they're excluded from assignment.
>
> The routing rules are stored as JSON with conditions like property, category, and priority. Rules are evaluated in order, and the first match wins."

**Key Points to Hit:**
- Round-robin: even distribution
- Least-loaded: balance workload
- Skip unavailable techs
- JSON-based routing rules

### Platform Area Script (1 minute):

> "For the platform, I handle the **Redis Caching Layer**.
>
> We cache two critical pieces of data: **technician availability** and **workload metrics**. Without caching, every assignment would query the database multiple times, which is slow.
>
> Availability is cached with a 5-minute TTL. When a technician's status changes - like going on break or ending their shift - we invalidate that cache entry immediately.
>
> Workload (open ticket count) is also cached and invalidated whenever a ticket is assigned or resolved. This keeps assignment fast while ensuring data accuracy.
>
> Cache hit rate is around 80%, which means 80% of requests are served from Redis in under 5ms instead of hitting PostgreSQL."

**Key Points to Hit:**
- Cache availability and workload
- 5-minute TTL
- Immediate invalidation on change
- 80% hit rate, <5ms response

### Client Rule (30 seconds):

> "Greenfield's after-hours rule affects routing. Between 22:00 and 07:00, urgent tickets don't go through normal routing - they go directly to the on-call technician.
>
> We bypass the routing engine and assignment strategies for these cases. The on-call schedule is stored in the database, so we look up who's on-call and assign directly to them."

### Worker-Stops-Mid-Job (30 seconds):

> "If the worker crashes while processing an escalation job, the job is safe in Redis. The job has an ID like `escalation:ticket-123:timestamp`, which prevents duplicates.
>
> When the worker restarts, it checks Redis for active or failed jobs and processes them. The escalation might be delayed by a few seconds, but it will happen. We've tested this by forcefully killing the worker, and the ticket still gets escalated correctly after restart."

---

## 👤 Member 4: Frontend Lead - SLA Dashboard

### Module Script (1.5 minutes):

> "I'm [Name], and I own the **SLA Monitoring Dashboard**.
>
> My module gives users a real-time view of SLA status for all tickets. Each ticket shows a **color-coded indicator**: green if under 50% of SLA time used, yellow for 50-75%, orange for 75-100%, and red if breached.
>
> The dashboard displays **time remaining** in a human-readable format like '2h 30m' or '< 5m' so users can prioritize urgent tickets.
>
> When a ticket hits 75%, a **warning banner** appears at the top of the ticket detail page. It's dismissible but persists even if you reload the page - stored in localStorage.
>
> At 100% breach, we show an **escalation alert** with a toast notification. Clicking it takes you directly to the breached ticket.
>
> Everything updates in real-time without page refresh using Socket.io. When an SLA percentage changes in the backend, the dashboard updates immediately."

**Key Points to Hit:**
- Color-coded status (green/yellow/orange/red)
- Real-time updates via Socket.io
- Warning banners at 75%
- Escalation alerts at 100%

### Platform Area Script (1 minute):

> "On the platform side, I integrated **Socket.io for Real-time Updates**.
>
> The backend emits events like `sla:update`, `sla:warning`, and `sla:breach`. The frontend listens for these events and updates the UI immediately.
>
> We use **rooms for multi-tenant isolation**. When a client connects, they join a room based on their tenant ID. This ensures Client A never sees Client B's data.
>
> The connection is authenticated using a JWT token. If the token is invalid or expired, the Socket.io connection is rejected.
>
> We also handle **reconnection** with exponential backoff. If the connection drops, the client automatically tries to reconnect after 1 second, then 2, then 4, up to 30 seconds."

**Key Points to Hit:**
- Socket.io events for SLA updates
- Tenant isolation via rooms
- JWT authentication
- Auto-reconnection logic

### Client Rule (30 seconds):

> "For Greenfield, after-hours urgent tickets trigger paging. On the dashboard, these tickets show a special badge saying 'On-Call Paged' so everyone knows the on-call tech was notified immediately.
>
> This visual indicator helps supervisors track that urgent after-hours issues are being handled without delay."

### Worker-Stops-Mid-Job (30 seconds):

> "When the worker stops, real-time updates might pause temporarily. The dashboard shows a 'connection lost' indicator if the Socket.io connection drops.
>
> However, SLA calculations continue in the database. When the worker restarts and processes pending jobs, the dashboard reconnects and updates to show the current state - including any escalations that happened while offline."

---

## 👤 Member 5: Full-stack Developer - Satisfaction Survey

### Module Script (1.5 minutes):

> "I'm [Name], and I built the **Customer Satisfaction Survey System**.
>
> My module automatically sends a feedback survey when a ticket is marked as resolved. The survey asks for a 1-5 star rating and optional comments.
>
> The key security feature is **signed, single-use links**. We generate a JWT token containing the ticket ID and tenant ID, sign it with our secret key, and include it in the survey URL.
>
> When the customer clicks the link, we verify the signature. If valid, they see the survey. After they submit, we mark the token as used in the database. If they try to use the same link again, we reject it with 'Survey already submitted.'
>
> Tokens expire after 7 days, so customers have a week to respond.
>
> On the backend, I handle the survey submission API that validates the token, stores the rating and comment, and returns a thank-you page. For the client rule, I also implemented **after-hours paging** - urgent tickets between 22:00 and 07:00 trigger immediate paging to the on-call technician."

**Key Points to Hit:**
- Auto-trigger on resolution
- Signed JWT tokens
- Single-use enforcement
- 7-day expiry
- After-hours paging

### Platform Area Script (1 minute):

> "For the platform, I set up **Docker and CI/CD Pipeline**.
>
> I created a Docker Compose file that runs the full stack locally - frontend, backend, PostgreSQL, Redis, and the BullMQ worker - with one command: `docker-compose up`.
>
> For CI/CD, I configured **GitHub Actions** to run on every pull request. The workflow starts PostgreSQL and Redis as services, runs migrations, seeds test data, executes all 24 tests, and builds the TypeScript project.
>
> If any test fails or the build breaks, the PR is blocked. This ensures main branch always has working code.
>
> I also set up automated deployment to Render on every merge to main, so production automatically updates after PR approval."

**Key Points to Hit:**
- Docker Compose for local dev
- GitHub Actions CI on every PR
- PostgreSQL + Redis services
- Automated deployment to Render

### Client Rule (30 seconds):

> "Greenfield's client rule is my responsibility. Urgent tickets between 22:00 and 07:00 trigger an immediate page to the on-call technician.
>
> I check the ticket priority and creation time. If both conditions are met - urgent AND after-hours - we look up the on-call schedule and send a page via SMS or PagerDuty API. Non-urgent tickets are queued until 9 AM."

### Worker-Stops-Mid-Job (30 seconds):

> "If the worker stops mid-job, the Docker setup ensures it restarts automatically with Docker Compose's `restart: unless-stopped` policy.
>
> In production on Render, their platform automatically restarts crashed workers within seconds. Meanwhile, the job remains in Redis unchanged.
>
> The CI/CD pipeline has tests specifically for this scenario - we simulate worker crashes and verify that jobs complete after restart with no data loss."

---

## 🎭 Full Team Rehearsal Script (15-20 minutes)

### Opening (1 minute) - Any Member:

> "Good morning/afternoon! We're presenting **DeskOps Phase 2: SLA Engine and Routing**, built for Greenfield Facilities.
>
> Greenfield manages 6 properties with about 2,000 units and 60 technicians. They needed an SLA system to ensure tickets are resolved on time.
>
> Today we'll walk you through our implementation. Each team member will explain their module and the platform infrastructure they built."

### Module Presentations (12-15 minutes):

**Order:**
1. Member 1: SLA Policy Engine + Database (3 min)
2. Member 2: Breach & Escalation + BullMQ (3 min)
3. Member 3: Routing & Assignment + Redis Cache (3 min)
4. Member 4: SLA Dashboard + Socket.io (3 min)
5. Member 5: Satisfaction Survey + Docker/CI-CD (3 min)

### Live Demo (2-3 minutes) - Any Member:

> "Now let me show you the system in action.
>
> [Screen share - open production URL]
>
> Here's our dashboard. I'll create a ticket... Notice the SLA indicator shows green at 10% because the ticket was just created with a 4-hour SLA.
>
> [Fast-forward clock or use test endpoint]
>
> Now at 75%, see the warning banner appear? The color changed to orange.
>
> [Show Redis]
>
> In Redis, we can see two delayed jobs - one for warning and one for escalation.
>
> [Stop worker]
>
> If I stop the worker now... and restart it... see? The job picks up and completes. No data lost."

### Closing (1 minute) - Any Member:

> "To summarize: We built a production-ready SLA system with business hours tracking, automatic pause/resume, and intelligent job scheduling.
>
> All 24 tests are passing, CI is green, and the system is deployed to production.
>
> Questions?"

---

## 🎤 Q&A: Common Questions

### Q1: "What happens if Redis goes down?"

**Answer:** 
> "Great question. If Redis goes down, we have two safeguards:
>
> First, Redis is configured with **AOF (Append-Only File) persistence**, which writes every change to disk. When Redis restarts, it replays the log and recovers all jobs.
>
> Second, in production on Render, we use their managed Redis service with automatic failover. If the primary fails, a replica is promoted within seconds.
>
> While Redis is down, new tickets can't schedule jobs, but the system logs errors and can re-schedule jobs once Redis is back."

### Q2: "What if a customer submits a ticket at 11:59 PM?"

**Answer:**
> "If it's an **urgent** ticket between 22:00 and 07:00, we immediately page the on-call technician per Greenfield's rule.
>
> If it's **non-urgent**, the ticket is created but the SLA clock doesn't start until 9 AM the next business day. So the customer isn't penalized for submitting after hours, but we also don't wake up technicians unnecessarily."

### Q3: "How do you handle tickets that go on hold?"

**Answer:**
> "When a ticket status changes to 'on-hold', we automatically pause the SLA clock. Time stops accumulating.
>
> When the ticket leaves on-hold - changing to 'in-progress' or any other status - we resume the clock. The paused time is excluded from all SLA calculations.
>
> This is fair because if we're waiting on the customer for information, that shouldn't count against our SLA."

### Q4: "Can SLA policies be different for different properties?"

**Answer:**
> "Yes! SLA policies are scoped by property, category, and priority. So Property A might have a 2-hour SLA for urgent maintenance, while Property B has 4 hours.
>
> This flexibility allows Greenfield to offer different service levels to different clients."

---

## ⏱️ Rehearsal Exercise

### Individual Practice (5 minutes per member):

1. **Set a 3-minute timer**
2. **Explain your module** without looking at notes
3. **Explain your platform area** (1 min)
4. **Answer the worker-stops question** (30 sec)

### Peer Review Questions:

**After each presentation, teammate asks:**

1. "What happens to your module if the worker stops mid-job?"
2. "How does your module handle the Greenfield client rule?"
3. "What would you do differently if you rebuilt this?"

### Full Team Rehearsal (20 minutes):

1. **Run through entire presentation** with timing
2. **Use actual production URL** for demo
3. **Have one person ask tough questions** at the end
4. **Identify weak points** and practice those again

---

## ✅ Rehearsal Checklist

### Each Member Can:
- [ ] Explain their module clearly in 1.5 minutes
- [ ] Explain their platform area in 1 minute
- [ ] Describe the Greenfield client rule in 30 seconds
- [ ] Explain worker-stops-mid-job in 30 seconds
- [ ] Answer "what-if" questions about their module
- [ ] Show confidence without reading from notes

### Team Has:
- [ ] Completed at least one full rehearsal (20 min)
- [ ] Timed each section to stay on schedule
- [ ] Practiced with the actual production URL
- [ ] Tested the demo login credentials
- [ ] Prepared answers to expected questions
- [ ] Assigned backup presenter in case someone is absent

---

## 🎯 Key Messages to Reinforce

**Throughout the presentation, emphasize:**

1. **Reliability**: "No job loss even if worker crashes"
2. **Testing**: "All 24 tests passing, 100% pass rate"
3. **Production-Ready**: "Deployed to production, running in Render"
4. **Client-Specific**: "Greenfield's after-hours rule implemented"
5. **Team Collaboration**: "Each member owned a module and platform area"

---

## 📝 Final Tips

### Do:
- ✅ Speak naturally, not like reading a script
- ✅ Make eye contact with the audience
- ✅ Use hand gestures to emphasize points
- ✅ Pause after key points
- ✅ Smile and show enthusiasm

### Don't:
- ❌ Read word-for-word from notes
- ❌ Rush through sections
- ❌ Use too much jargon
- ❌ Forget to breathe
- ❌ Apologize for mistakes

---

**Good luck with your presentation! 🎉**

**Remember:** You built this system. You know it better than anyone. Be confident! 🚀
