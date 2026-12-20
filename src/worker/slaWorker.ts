import { Worker, Job } from 'bullmq';
import { getRedisConnection } from './redis.js';
import {
  SlaJobType,
  SlaJobData,
  SlaWarningJobData,
  SlaEscalationJobData,
} from './slaQueue.js';

/**
 * Mock ticket service - replace with actual implementation
 */
interface Ticket {
  id: string;
  status: string;
  tenantId: string;
}

// In production, this would query the database
async function getTicket(ticketId: string, tenantId: string): Promise<Ticket | null> {
  // TODO: Implement actual database query
  // For now, return mock data for testing
  return {
    id: ticketId,
    status: 'open',
    tenantId,
  };
}

/**
 * Process SLA warning job (75% threshold)
 */
async function processWarningJob(job: Job<SlaWarningJobData>): Promise<void> {
  const { ticketId, tenantId, targetTime, warningThreshold } = job.data;
  
  console.log(`[SLA Worker] Processing warning job for ticket ${ticketId}`);
  
  // Re-check ticket state before acting
  const ticket = await getTicket(ticketId, tenantId);
  
  if (!ticket) {
    console.log(`[SLA Worker] Ticket ${ticketId} not found, skipping warning`);
    return;
  }
  
  // Exit if ticket is already resolved
  if (ticket.status === 'resolved' || ticket.status === 'closed') {
    console.log(`[SLA Worker] Ticket ${ticketId} already resolved, skipping warning`);
    return;
  }
  
  // Send warning notification
  console.log(`[SLA Worker] ⚠️  SLA Warning: Ticket ${ticketId} at ${warningThreshold * 100}%`);
  console.log(`[SLA Worker] Target time: ${targetTime}`);
  
  // TODO: Implement actual warning logic:
  // - Send notification to assignee
  // - Log warning in sla_tracking table
  // - Emit Socket.io event for real-time UI update
}

/**
 * Process SLA escalation job (100% threshold - breach)
 */
async function processEscalationJob(job: Job<SlaEscalationJobData>): Promise<void> {
  const { ticketId, tenantId, targetTime, breachThreshold } = job.data;
  
  console.log(`[SLA Worker] Processing escalation job for ticket ${ticketId}`);
  
  // Re-check ticket state before acting
  const ticket = await getTicket(ticketId, tenantId);
  
  if (!ticket) {
    console.log(`[SLA Worker] Ticket ${ticketId} not found, skipping escalation`);
    return;
  }
  
  // Exit if ticket is already resolved
  if (ticket.status === 'resolved' || ticket.status === 'closed') {
    console.log(`[SLA Worker] Ticket ${ticketId} already resolved, skipping escalation`);
    return;
  }
  
  // Trigger escalation
  console.log(`[SLA Worker] 🚨 SLA BREACH: Ticket ${ticketId} at ${breachThreshold * 100}%`);
  console.log(`[SLA Worker] Target time: ${targetTime}`);
  
  // TODO: Implement actual escalation logic:
  // - Reassign to manager or senior tech
  // - Send escalation notification
  // - Log breach in sla_tracking table
  // - Update ticket status to 'escalated'
  // - Emit Socket.io event for real-time alert
}

/**
 * Main job processor
 */
async function processSlaJob(job: Job<SlaJobData>): Promise<void> {
  console.log(`[SLA Worker] Job ${job.id} of type ${job.name} started`);
  
  try {
    if (job.name === SlaJobType.WARNING) {
      await processWarningJob(job as Job<SlaWarningJobData>);
    } else if (job.name === SlaJobType.ESCALATION) {
      await processEscalationJob(job as Job<SlaEscalationJobData>);
    } else {
      console.error(`[SLA Worker] Unknown job type: ${job.name}`);
    }
    
    console.log(`[SLA Worker] Job ${job.id} completed successfully`);
  } catch (error) {
    console.error(`[SLA Worker] Job ${job.id} failed:`, error);
    throw error; // Re-throw to trigger retry
  }
}

/**
 * Create and start SLA worker
 */
export function createSlaWorker() {
  const worker = new Worker<SlaJobData>('sla', processSlaJob, {
    connection: getRedisConnection(),
    concurrency: 5, // Process up to 5 jobs concurrently
    limiter: {
      max: 10, // Max 10 jobs
      duration: 1000, // Per second
    },
  });
  
  // Event handlers
  worker.on('completed', (job) => {
    console.log(`[SLA Worker] ✅ Job ${job.id} completed`);
  });
  
  worker.on('failed', (job, err) => {
    console.error(`[SLA Worker] ❌ Job ${job?.id} failed:`, err.message);
  });
  
  worker.on('error', (err) => {
    console.error('[SLA Worker] Worker error:', err);
  });
  
  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('[SLA Worker] SIGTERM received, closing worker...');
    await worker.close();
    process.exit(0);
  });
  
  process.on('SIGINT', async () => {
    console.log('[SLA Worker] SIGINT received, closing worker...');
    await worker.close();
    process.exit(0);
  });
  
  console.log('[SLA Worker] Worker started and listening for jobs...');
  
  return worker;
}

// Start worker if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  createSlaWorker();
}
