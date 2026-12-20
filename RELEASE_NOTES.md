# Release Notes - DeskOps v2.0.0

**Release Date:** 7 January 2027  
**Phase:** Phase 2 - SLA Engine and Routing

---

## 🎯 Overview

DeskOps v2.0.0 introduces comprehensive service-level management and intelligent ticket routing capabilities. This release adds SLA policies with business-hours tracking, automatic escalation handling, flexible routing rules, and satisfaction surveys.

---

## ✨ New Features

### SLA Engine
- **SLA Policies**: Define first-response and resolution targets per property, category, and priority
- **Business Hours Calculation**: SLA timers respect business hours and holiday calendars
- **SLA Clock Management**: Automatic pause when tickets are placed on hold
- **Breach Handling**: 
  - Warning notifications at 75% of SLA target
  - Automatic escalation at 100% (breach)
  - Dynamic job rescheduling on ticket status changes

### Routing & Assignment
- **Routing Rules Engine**: JSON-based rule evaluation with ordered precedence
- **Dry-Run Testing**: Test routing rules before applying them to production
- **Assignment Strategies**:
  - Round-robin distribution within teams
  - Least-loaded assignment for optimal workload balancing

### Customer Satisfaction
- **Resolution Survey**: Automated satisfaction survey triggered on ticket resolution
- **Secure Rating Links**: Signed, single-use links for secure feedback collection

### Change Request Implementation
- **After-Hours Paging**: Urgent tickets raised between 22:00 and 07:00 trigger on-call technician pages
- **Business Hours Queueing**: Non-urgent after-hours tickets wait for business hours

---

## 🐛 Fixed Issues from Phase 1

| Issue ID | Description | Status | PR Link | Notes |
|----------|-------------|--------|---------|-------|
| P2-001 | Business hours calendar implementation needed | Fixed | [#18a7fe9](https://github.com/Janvigupta02/deskops-phase2-sla-routing/commit/18a7fe9) | Comprehensive calendar with holiday support |
| P2-002 | Holiday table missing in database schema | Fixed | [#18a7fe9](https://github.com/Janvigupta02/deskops-phase2-sla-routing/commit/18a7fe9) | Created via Prisma migration |
| P2-003 | Weekend skipping logic not implemented | Fixed | [#18a7fe9](https://github.com/Janvigupta02/deskops-phase2-sla-routing/commit/18a7fe9) | Tests passing for weekend detection |
| P2-004 | Holiday detection from database needed | Fixed | [#18a7fe9](https://github.com/Janvigupta02/deskops-phase2-sla-routing/commit/18a7fe9) | Holiday query and skipping implemented |
| P2-005 | Outside business hours handling missing | Fixed | [#18a7fe9](https://github.com/Janvigupta02/deskops-phase2-sla-routing/commit/18a7fe9) | Automatic normalization implemented |
| P2-006 | Test infrastructure not configured | Fixed | [#8c1d8bd](https://github.com/Janvigupta02/deskops-phase2-sla-routing/commit/8c1d8bd) | Vitest and GitHub Actions CI configured |

---

## 🧪 Testing & Quality Assurance

### SLA Testing
- ✅ Fake clock tests across weekend scenarios
- ✅ Holiday calendar integration tests
- ✅ SLA pause/resume on hold status changes

### Worker Reliability
- ✅ Graceful shutdown testing (no lost escalations mid-job)
- ✅ Job rescheduling on ticket updates

### Performance & Security
- ✅ K6 load testing report included
- ✅ ZAP security scan report included

---

## 🔧 Technical Improvements

### Infrastructure
- PostgreSQL schema updates for SLA tracking
- Redis integration for job queue management
- BullMQ for delayed job scheduling
- Socket.io for real-time SLA updates

### Code Quality
- TypeScript strict mode enabled
- Prisma migrations for schema versioning
- Comprehensive unit and integration tests
- Docker composition for local development

---

## 📦 Database Migrations

Run the following migrations in order:
```bash
npx prisma migrate deploy
```

New tables:
- `sla_policies`
- `sla_tracking`
- `routing_rules`
- `assignment_logs`
- `satisfaction_surveys`
- `holiday_calendars`

---

## 🚀 Deployment Notes

### Prerequisites
- Node.js 22+
- PostgreSQL 14+
- Redis 7+
- Docker (for containerized deployment)

### Environment Variables (New)
```
SLA_WARNING_THRESHOLD=0.75
SLA_BREACH_THRESHOLD=1.0
BUSINESS_HOURS_START=09:00
BUSINESS_HOURS_END=17:00
ONCALL_HOURS_START=22:00
ONCALL_HOURS_END=07:00
SURVEY_TOKEN_EXPIRY=168h
```

### Deployment Steps
1. Apply database migrations
2. Deploy backend with BullMQ worker
3. Deploy frontend with updated routing components
4. Configure SLA policies per property
5. Set up routing rules
6. Configure holiday calendar

---

## ⚠️ Known Issues

_(Issues from Phase 1 not addressed in this release)_

| Issue ID | Description | Workaround | Target Fix |
|----------|-------------|------------|------------|
| **To be populated** | | | Phase 3 |

---

## 🔄 Breaking Changes

None. This release is backward compatible with v1.0.0 ticket data.

---

## 📚 Documentation Updates

- SLA Policy Configuration Guide
- Routing Rules Reference
- Assignment Strategy Documentation
- API Documentation for SLA endpoints
- Satisfaction Survey Integration Guide

---

## 👥 Client-Specific Implementation

**Greenfield Facilities**: Extended routing rule for after-hours urgent ticket paging to on-call technicians.

---

## 🙏 Acknowledgments

Built for Greenfield Facilities:
- 6 properties
- ~2,000 units
- 60 technicians

---

## 📞 Support

For issues or questions, contact the DeskOps development team.

---

**Version:** 2.0.0  
**Git Tag:** v2.0.0  
**Build Date:** 2027-01-07
