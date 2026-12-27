import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { Queue, Worker, Job } from 'bullmq';
import {
  slaQueue,
  addWarningJob,
  addEscalationJob,
  scheduleSlaTasks,
  cancelSlaJobs,
  getDelayedJobsForTicket,
  SlaJobType,
  SlaWarningJobData,
  SlaEscalationJobData,
} from './slaQueue.js';
import { getRedisConnection } from './redis.js';

describe('SLA Queue - Delayed Jobs', () => {
  let testWorker: Worker;
  
  beforeAll(async () => {
    // Clean up any existing jobs before tests
    await slaQueue.drain(true);
    await slaQueue.clean(0, 0, 'completed');
    await slaQueue.clean(0, 0, 'failed');
  });
  
  afterEach(async () => {
    // Clean up after each test
    await slaQueue.drain(true);
    await slaQueue.clean(0, 0, 'completed');
    await slaQueue.clean(0, 0, 'failed');
  });
  
  afterAll(async () => {
    // Close worker and queue
    if (testWorker) {
      await testWorker.close();
    }
    await slaQueue.close();
  });
  
  it('should add a delayed job and verify it is in delayed state', async () => {
    const ticketId = 'ticket-001';
    const tenantId = 'tenant-001';
    const targetTime = new Date(Date.now() + 10000).toISOString(); // 10 seconds from now
    
    // Add a warning job with 5 second delay
    const job = await addWarningJob(
      {
        ticketId,
        tenantId,
        targetTime,
        warningThreshold: 0.75,
      },
      5000 // 5 second delay
    );
    
    // Verify job was created
    expect(job).toBeDefined();
    expect(job.id).toBeDefined();
    expect(job.name).toBe(SlaJobType.WARNING);
    
    // Check job is in delayed state
    const jobState = await job.getState();
    expect(jobState).toBe('delayed');
    
    // Verify job data
    expect(job.data.ticketId).toBe(ticketId);
    expect(job.data.tenantId).toBe(tenantId);
    expect(job.data.warningThreshold).toBe(0.75);
    
    // Verify delay is set correctly
    expect(job.opts.delay).toBe(5000);
    
    // Check job appears in delayed jobs
    const delayedJobs = await slaQueue.getDelayed();
    expect(delayedJobs.length).toBeGreaterThan(0);
    expect(delayedJobs.some(j => j.id === job.id)).toBe(true);
  });
  
  it('should create two delayed jobs (75% and 100%) when ticket is created', async () => {
    const ticketId = 'ticket-002';
    const tenantId = 'tenant-001';
    const slaMinutes = 60; // 1 hour SLA
    const targetTime = new Date(Date.now() + slaMinutes * 60 * 1000).toISOString();
    
    // Schedule both warning and escalation
    const { warningJob, escalationJob } = await scheduleSlaTasks(
      ticketId,
      tenantId,
      targetTime,
      slaMinutes
    );
    
    // Verify both jobs created
    expect(warningJob).toBeDefined();
    expect(escalationJob).toBeDefined();
    
    // Verify job types
    expect(warningJob.name).toBe(SlaJobType.WARNING);
    expect(escalationJob.name).toBe(SlaJobType.ESCALATION);
    
    // Verify both are delayed
    const warningState = await warningJob.getState();
    const escalationState = await escalationJob.getState();
    expect(warningState).toBe('delayed');
    expect(escalationState).toBe('delayed');
    
    // Verify warning is scheduled before escalation
    const warningDelay = warningJob.opts.delay || 0;
    const escalationDelay = escalationJob.opts.delay || 0;
    expect(warningDelay).toBeLessThan(escalationDelay);
    
    // Verify delays are approximately correct (75% and 100%)
    const targetMs = new Date(targetTime).getTime() - Date.now();
    expect(warningDelay).toBeCloseTo(targetMs * 0.75, -2); // Within 100ms
    expect(escalationDelay).toBeCloseTo(targetMs, -2);
    
    // Check both jobs are in Redis
    const delayedJobs = await getDelayedJobsForTicket(ticketId);
    expect(delayedJobs.length).toBe(2);
  });
  
  it('should exit without action when ticket is already resolved', async () => {
    const ticketId = 'ticket-resolved';
    const tenantId = 'tenant-001';
    const targetTime = new Date(Date.now() + 1000).toISOString();
    
    let jobProcessed = false;
    let jobExitedEarly = false;
    
    // Create a test worker that tracks job execution
    testWorker = new Worker(
      'sla',
      async (job: Job) => {
        jobProcessed = true;
        
        // Simulate checking ticket status
        const ticket = {
          id: job.data.ticketId,
          status: 'resolved', // Ticket is already resolved
          tenantId: job.data.tenantId,
        };
        
        // Exit early if resolved
        if (ticket.status === 'resolved' || ticket.status === 'closed') {
          jobExitedEarly = true;
          return; // Exit without taking action
        }
        
        // This should not execute
        throw new Error('Job should have exited early for resolved ticket');
      },
      {
        connection: getRedisConnection(),
      }
    );
    
    // Add warning job with minimal delay
    await addWarningJob(
      {
        ticketId,
        tenantId,
        targetTime,
        warningThreshold: 0.75,
      },
      100 // 100ms delay
    );
    
    // Wait for job to process
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Verify job was processed but exited early
    expect(jobProcessed).toBe(true);
    expect(jobExitedEarly).toBe(true);
    
    await testWorker.close();
  });
  
  it('should retry job on failure with exponential backoff', async () => {
    const ticketId = 'ticket-retry';
    const tenantId = 'tenant-001';
    const targetTime = new Date(Date.now() + 1000).toISOString();
    
    let attemptCount = 0;
    const maxAttempts = 3;
    
    // Create a worker that fails on first attempts
    testWorker = new Worker(
      'sla',
      async (job: Job) => {
        attemptCount++;
        
        if (attemptCount < maxAttempts) {
          // Fail on first 2 attempts
          throw new Error(`Attempt ${attemptCount} failed`);
        }
        
        // Succeed on 3rd attempt
        return;
      },
      {
        connection: getRedisConnection(),
      }
    );
    
    // Track failed events
    const failedEvents: any[] = [];
    testWorker.on('failed', (job, error) => {
      failedEvents.push({
        attempt: job?.attemptsMade,
        error: error.message,
      });
    });
    
    // Add warning job with minimal delay
    const job = await addWarningJob(
      {
        ticketId,
        tenantId,
        targetTime,
        warningThreshold: 0.75,
      },
      100 // 100ms delay
    );
    
    // Wait for retries to complete
    await new Promise(resolve => setTimeout(resolve, 8000)); // Allow time for retries
    
    // Verify job was attempted multiple times
    expect(attemptCount).toBe(maxAttempts);
    expect(failedEvents.length).toBe(maxAttempts - 1); // 2 failures before success
    
    // Verify job eventually completed
    const finalState = await job.getState();
    expect(finalState).toBe('completed');
    
    await testWorker.close();
   }, 15000);
  
  it('should cancel all SLA jobs when ticket is resolved', async () => {
    const ticketId = 'ticket-cancel';
    const tenantId = 'tenant-001';
    const slaMinutes = 60;
    const targetTime = new Date(Date.now() + slaMinutes * 60 * 1000).toISOString();
    
    // Schedule warning and escalation jobs
    await scheduleSlaTasks(ticketId, tenantId, targetTime, slaMinutes);
    
    // Verify jobs exist
    let delayedJobs = await getDelayedJobsForTicket(ticketId);
    expect(delayedJobs.length).toBe(2);
    
    // Cancel all jobs for this ticket
    const canceledCount = await cancelSlaJobs(ticketId);
    expect(canceledCount).toBe(2);
    
    // Verify jobs are removed
    delayedJobs = await getDelayedJobsForTicket(ticketId);
    expect(delayedJobs.length).toBe(0);
  });
  
  it('should handle multiple tickets with separate job schedules', async () => {
    const ticket1 = 'ticket-multi-1';
    const ticket2 = 'ticket-multi-2';
    const ticket3 = 'ticket-multi-3';
    const tenantId = 'tenant-001';
    const slaMinutes = 60;
    
    // Schedule jobs for three different tickets
    const target1 = new Date(Date.now() + slaMinutes * 60 * 1000).toISOString();
    const target2 = new Date(Date.now() + slaMinutes * 60 * 1000 * 2).toISOString();
    const target3 = new Date(Date.now() + slaMinutes * 60 * 1000 * 3).toISOString();
    
    await scheduleSlaTasks(ticket1, tenantId, target1, slaMinutes);
    await scheduleSlaTasks(ticket2, tenantId, target2, slaMinutes * 2);
    await scheduleSlaTasks(ticket3, tenantId, target3, slaMinutes * 3);
    
    // Verify each ticket has 2 jobs
    const jobs1 = await getDelayedJobsForTicket(ticket1);
    const jobs2 = await getDelayedJobsForTicket(ticket2);
    const jobs3 = await getDelayedJobsForTicket(ticket3);
    
    expect(jobs1.length).toBe(2);
    expect(jobs2.length).toBe(2);
    expect(jobs3.length).toBe(2);
    
    // Verify total delayed jobs
    const allDelayed = await slaQueue.getDelayed();
    expect(allDelayed.length).toBe(6);
    
    // Cancel jobs for ticket2 only
    await cancelSlaJobs(ticket2);
    
    // Verify ticket2 jobs removed, others remain
    const remainingJobs2 = await getDelayedJobsForTicket(ticket2);
    const remainingJobs1 = await getDelayedJobsForTicket(ticket1);
    const remainingJobs3 = await getDelayedJobsForTicket(ticket3);
    
    expect(remainingJobs2.length).toBe(0);
    expect(remainingJobs1.length).toBe(2);
    expect(remainingJobs3.length).toBe(2);
  });
  
  it('should respect job priority (warning > escalation)', async () => {
    const ticketId = 'ticket-priority';
    const tenantId = 'tenant-001';
    const targetTime = new Date(Date.now() + 10000).toISOString();
    
    const warningJob = await addWarningJob(
      {
        ticketId,
        tenantId,
        targetTime,
        warningThreshold: 0.75,
      },
      1000
    );
    
    const escalationJob = await addEscalationJob(
      {
        ticketId,
        tenantId,
        targetTime,
        breachThreshold: 1.0,
      },
      1000
    );
    
    // Verify priorities
    expect(warningJob.opts.priority).toBe(2);
    expect(escalationJob.opts.priority).toBe(1);
    expect(warningJob.opts.priority).toBeGreaterThan(escalationJob.opts.priority || 0);
  });
});
