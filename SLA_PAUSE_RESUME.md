# SLA Clock Pause and Resume Documentation

## 🎯 Overview

The SLA system automatically pauses the clock when a ticket is placed on hold and resumes when it leaves the on-hold state. This ensures that SLA time only accumulates when tickets are actively being worked on.

## 🏗️ How It Works

### State Transitions

```
┌─────────────┐   on-hold    ┌─────────────┐
│   ACTIVE    │──────────────▶│   PAUSED    │
│  Clock runs │               │ Clock stops │
└─────────────┘◀──────────────┘─────────────┘
                 leave hold
```

### Time Calculation

```
Total SLA Time = (Target Time - Start Time)

Elapsed Time = (Current Time - Start Time) - Total Paused Time

Time Remaining = Total SLA Time - Elapsed Time
```

### Example Scenario

```
9:00 AM - Ticket created (4 hour SLA, target: 1:00 PM)
10:00 AM - 1 hour elapsed (25% used)
10:00 AM - Ticket placed ON HOLD
12:00 PM - Still on hold (clock paused for 2 hours)
         - Elapsed time: still 1 hour
12:00 PM - Ticket taken OFF HOLD (resume)
1:00 PM - 1 more hour elapsed (total: 2 hours, 50% used)
3:00 PM - 2 more hours elapsed (total: 4 hours, 100% - BREACH)

Wall clock: 6 hours (9 AM to 3 PM)
SLA time: 4 hours (excluding 2 hours on hold)
```

## 📊 SLA Tracking Fields

```typescript
interface SlaTracking {
  id: string;              // Unique identifier
  ticketId: string;        // Ticket being tracked
  tenantId: string;        // Tenant isolation
  targetTime: Date;        // When SLA breaches
  startTime: Date;         // Ticket creation time
  pausedAt: Date | null;   // When clock paused (null if active)
  totalPausedMs: number;   // Total paused milliseconds
  status: 'active' | 'paused' | 'completed' | 'breached';
  createdAt: Date;
  updatedAt: Date;
}
```

## 🔧 Core Functions

### Create Tracking

```typescript
import { createSlaTracking } from './src/sla/slaService';

const tracking = createSlaTracking(
  'ticket-123',
  'tenant-001',
  new Date('2026-12-21T13:00:00Z'), // target
  new Date('2026-12-21T09:00:00Z')  // start
);
```

### Pause Clock

```typescript
import { pauseSlaClock } from './src/sla/slaService';

// Manual pause
pauseSlaClock('ticket-123');

// Or use status change handler
handleTicketStatusChange('ticket-123', 'on-hold', 'open');
```

### Resume Clock

```typescript
import { resumeSlaClock } from './src/sla/slaService';

// Manual resume
resumeSlaClock('ticket-123');

// Or use status change handler
handleTicketStatusChange('ticket-123', 'in-progress', 'on-hold');
```

### Calculate Elapsed Time

```typescript
import { calculateElapsedTime } from './src/sla/slaService';

const elapsed = calculateElapsedTime(tracking);
console.log(`Elapsed: ${elapsed / 1000 / 60} minutes`);
```

### Calculate Time Remaining

```typescript
import { calculateTimeRemaining } from './src/sla/slaService';

const remaining = calculateTimeRemaining(tracking);
if (remaining < 0) {
  console.log('SLA BREACHED!');
} else {
  console.log(`Time remaining: ${remaining / 1000 / 60} minutes`);
}
```

### Check Breach Status

```typescript
import { isBreached } from './src/sla/slaService';

if (isBreached(tracking)) {
  console.log('⚠️ SLA has been breached');
}
```

### Get SLA Percentage

```typescript
import { getSlaPercentage } from './src/sla/slaService';

const percentage = getSlaPercentage(tracking);
console.log(`SLA ${percentage.toFixed(1)}% used`);

if (percentage >= 75 && percentage < 100) {
  console.log('⚠️ Warning: 75% threshold reached');
} else if (percentage >= 100) {
  console.log('🚨 Breach: 100% threshold exceeded');
}
```

## 🧪 Test Coverage

### Test 1: Clock Does Not Move While On Hold

```typescript
it('should not accumulate time while ticket is on hold', () => {
  // Create ticket with 4 hour SLA
  const tracking = createSlaTracking(...);
  
  // Run for 1 hour → 25% elapsed
  advanceTime(1 hour);
  expect(elapsed).toBe(1 hour);
  
  // Pause clock
  pauseSlaClock(ticketId);
  
  // Wait 2 hours → still 25% (clock frozen)
  advanceTime(2 hours);
  expect(elapsed).toBe(1 hour); // ✅ No change!
  
  // Even past target time, not breached
  advanceTime(past target);
  expect(isBreached()).toBe(false); // ✅ Paused
});
```

**Status:** ✅ PASSING

### Test 2: Clock Resumes After Leaving On-Hold

```typescript
it('should resume time accumulation when ticket leaves on-hold', () => {
  // Create and run for 1 hour
  createSlaTracking(...);
  advanceTime(1 hour);
  
  // Pause for 2 hours
  pauseSlaClock(ticketId);
  advanceTime(2 hours);
  
  // Resume
  resumeSlaClock(ticketId);
  
  // Run for 1 more hour → total 2 hours active
  advanceTime(1 hour);
  expect(elapsed).toBe(2 hours); // ✅ Resumed!
  expect(totalPaused).toBe(2 hours);
  
  // Run 2 more hours → 4 hours total → breach
  advanceTime(2 hours);
  expect(isBreached()).toBe(true); // ✅ Correctly breached
});
```

**Status:** ✅ PASSING

### Test 3: Multiple Pause Cycles

```typescript
it('should handle multiple pause periods correctly', () => {
  createSlaTracking(...); // 4 hour SLA
  
  advanceTime(30 min);           // 30 min elapsed
  pause(); advanceTime(30 min);  // 30 min paused
  resume(); advanceTime(60 min); // 90 min elapsed
  pause(); advanceTime(60 min);  // 60 min paused
  resume(); advanceTime(30 min); // 120 min elapsed
  
  expect(elapsed).toBe(120 min);
  expect(totalPaused).toBe(90 min); // ✅ Tracks all pauses
});
```

**Status:** ✅ PASSING

### Test 4: Status Change Integration

```typescript
it('should automatically pause/resume on status change', () => {
  createSlaTracking(...);
  
  // Change to on-hold → auto pause
  handleTicketStatusChange(id, 'on-hold', 'open');
  expect(status).toBe('paused'); // ✅ Auto paused
  
  // Change from on-hold → auto resume
  handleTicketStatusChange(id, 'in-progress', 'on-hold');
  expect(status).toBe('active'); // ✅ Auto resumed
});
```

**Status:** ✅ PASSING

## 📈 Acceptance Criteria

| Criteria | Status | Test |
|----------|--------|------|
| SLA clock does not move while on hold | ✅ PASS | Test 1 |
| SLA clock resumes after leaving on-hold | ✅ PASS | Test 2 |
| Multiple pause/resume cycles work | ✅ PASS | Test 3 |
| Automatic pause on status change | ✅ PASS | Test 4 |
| Automatic resume on status change | ✅ PASS | Test 4 |
| Paused time excluded from calculations | ✅ PASS | All tests |
| Time remaining correct after resume | ✅ PASS | Test 2 |

## 🎨 Usage Examples

### Example 1: Basic Pause/Resume

```typescript
import {
  createSlaTracking,
  pauseSlaClock,
  resumeSlaClock,
  getSlaPercentage,
} from './src/sla/slaService';

// Create ticket
const startTime = new Date('2026-12-21T09:00:00Z');
const targetTime = new Date('2026-12-21T13:00:00Z'); // 4 hours

const tracking = createSlaTracking(
  'ticket-001',
  'tenant-001',
  targetTime,
  startTime
);

console.log('Ticket created with 4 hour SLA');

// Work for 1 hour
// ... time passes ...
console.log(`SLA at ${getSlaPercentage(tracking)}%`);

// Place on hold
pauseSlaClock('ticket-001');
console.log('⏸️  Ticket on hold - clock paused');

// ... customer provides information 2 hours later ...

// Resume work
resumeSlaClock('ticket-001');
console.log('▶️  Ticket resumed - clock running');

// Continue work
// ... 3 more hours pass ...
console.log(`SLA at ${getSlaPercentage(tracking)}%`);
// Output: 100% (1 hour before pause + 3 hours after = 4 hours)
```

### Example 2: Status Change Integration

```typescript
import { handleTicketStatusChange } from './src/sla/slaService';

// In your ticket update API
app.patch('/api/tickets/:id/status', async (req, res) => {
  const { ticketId } = req.params;
  const { status } = req.body;
  
  // Get current ticket
  const ticket = await getTicket(ticketId);
  const previousStatus = ticket.status;
  
  // Update ticket status
  await updateTicketStatus(ticketId, status);
  
  // Update SLA tracking
  const tracking = handleTicketStatusChange(
    ticketId,
    status,
    previousStatus
  );
  
  if (tracking?.status === 'paused') {
    console.log('⏸️  SLA clock paused');
  } else if (tracking?.status === 'active') {
    console.log('▶️  SLA clock resumed');
  }
  
  res.json({ ticket, slaTracking: tracking });
});
```

### Example 3: Dashboard Display

```typescript
import {
  getSlaTracking,
  calculateTimeRemaining,
  getSlaPercentage,
} from './src/sla/slaService';

function getSlaStatus(ticketId: string) {
  const tracking = getSlaTracking(ticketId);
  if (!tracking) return null;
  
  const percentage = getSlaPercentage(tracking);
  const remaining = calculateTimeRemaining(tracking);
  
  let color: string;
  let icon: string;
  
  if (tracking.status === 'paused') {
    color = 'gray';
    icon = '⏸️';
  } else if (percentage < 50) {
    color = 'green';
    icon = '✅';
  } else if (percentage < 75) {
    color = 'yellow';
    icon = '⚠️';
  } else if (percentage < 100) {
    color = 'orange';
    icon = '🔶';
  } else {
    color = 'red';
    icon = '🚨';
  }
  
  return {
    percentage: Math.round(percentage),
    remaining: Math.max(0, remaining),
    color,
    icon,
    isPaused: tracking.status === 'paused',
    totalPausedTime: tracking.totalPausedMs,
  };
}
```

## 🔍 Edge Cases

### Already Paused

```typescript
pauseSlaClock(ticketId);
pauseSlaClock(ticketId); // No-op, stays paused at original time
```

### Resume When Not Paused

```typescript
resumeSlaClock(ticketId); // No-op, stays active
```

### Very Long Pause

```typescript
// Pause for days or weeks - no problem!
pauseSlaClock(ticketId);
// ... 7 days pass ...
resumeSlaClock(ticketId);
// SLA time still accurate
```

### Completed Ticket

```typescript
pauseSlaClock('completed-ticket'); // No-op, can't pause completed
```

## 🚀 Integration with Job Queue

When SLA clock is paused or resumed, jobs should be rescheduled:

```typescript
import { cancelSlaJobs, scheduleSlaTasks } from './src/worker/slaQueue';
import { calculateTimeRemaining } from './src/sla/slaService';

async function onTicketStatusChange(ticketId: string, newStatus: string) {
  const tracking = handleTicketStatusChange(ticketId, newStatus, ...);
  
  if (tracking.status === 'paused') {
    // Cancel existing jobs
    await cancelSlaJobs(ticketId);
    console.log('Jobs cancelled - ticket on hold');
  } else if (tracking.status === 'active') {
    // Reschedule with new times
    await cancelSlaJobs(ticketId);
    
    const remaining = calculateTimeRemaining(tracking);
    const newTargetTime = new Date(Date.now() + remaining);
    
    await scheduleSlaTasks(
      ticketId,
      tracking.tenantId,
      newTargetTime.toISOString(),
      remaining / 60000 // minutes
    );
    
    console.log('Jobs rescheduled with updated times');
  }
}
```

## 📊 Database Schema (Future)

```sql
CREATE TABLE sla_tracking (
  id UUID PRIMARY KEY,
  ticket_id UUID NOT NULL,
  tenant_id UUID NOT NULL,
  target_time TIMESTAMP NOT NULL,
  start_time TIMESTAMP NOT NULL,
  paused_at TIMESTAMP,
  total_paused_ms INTEGER DEFAULT 0,
  status VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  INDEX idx_ticket_id (ticket_id),
  INDEX idx_tenant_id (tenant_id),
  INDEX idx_status (status)
);

CREATE TABLE sla_pause_history (
  id UUID PRIMARY KEY,
  sla_tracking_id UUID REFERENCES sla_tracking(id),
  paused_at TIMESTAMP NOT NULL,
  resumed_at TIMESTAMP,
  duration_ms INTEGER,
  reason VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);
```

## 🎉 Summary

✅ **Completed Implementation:**
- SLA clock pause on on-hold state
- SLA clock resume on leaving on-hold
- Multiple pause/resume cycles
- Paused time excluded from calculations
- Automatic pause/resume on status change
- Comprehensive test coverage (12 tests)

**All acceptance criteria met:**
- ✅ Clock does not move while on hold
- ✅ Clock resumes after leaving on-hold
- ✅ Tests pass in CI

**Next Steps:**
- Integrate with database (Prisma)
- Add pause history tracking
- Reschedule jobs on pause/resume
- Add Socket.io real-time updates
- UI indicators for paused state
