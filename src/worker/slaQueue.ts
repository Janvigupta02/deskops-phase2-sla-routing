import { Queue, QueueOptions } from 'bullmq';
import { getRedisConnection } from './redis.js';

/**
 * SLA job types
 */
export enum SlaJobType {
  WARNING = 'sla:warning',
  ESCALATION = 'sla:escalation',
}

/**
 * Job data for SLA warning (75%)
 */
export interface SlaWarningJobData {
  ticketId: string;
  tenantId: string;
  targetTime: string; // ISO timestamp
  warningThreshold: number; // 0.75 for 75%
}

/**
 * Job data for SLA escalation (100%)
 */
export interface SlaEscalationJobData {
  ticketId: string;
  tenantId: string;
  targetTime: string; // ISO timestamp
  breachThreshold: number; // 1.0 for 100%
}

export type SlaJobData = SlaWarningJobData | SlaEscalationJobData;

/**
 * Queue options with retry configuration
 */
const queueOptions: QueueOptions = {
  connection: getRedisConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000, // Start with 2 seconds
    },
    removeOnComplete: {
      count: 100, // Keep last 100 completed jobs
      age: 24 * 3600, // 24 hours
    },
    removeOnFail: {
      count: 1000, // Keep last 1000 failed jobs for debugging
    },
  },
};

/**
 * SLA Queue for warnings and escalations
 */
export const slaQueue = new Queue<SlaJobData>('sla', queueOptions);

/**
 * Add SLA warning job (75% threshold)
 * 
 * @param data Job data with ticket and threshold info
 * @param delayMs Delay in milliseconds before job executes
 * @returns Job instance
 */
export async function addWarningJob(
  data: SlaWarningJobData,
  delayMs: number
) {
  const jobId = `warning:${data.ticketId}:${Date.now()}`;
  
  return await slaQueue.add(
    SlaJobType.WARNING,
    data,
    {
      jobId,
      delay: delayMs,
      priority: 2, // Higher priority than escalation
    }
  );
}

/**
 * Add SLA escalation job (100% threshold)
 * 
 * @param data Job data with ticket and threshold info
 * @param delayMs Delay in milliseconds before job executes
 * @returns Job instance
 */
export async function addEscalationJob(
  data: SlaEscalationJobData,
  delayMs: number
) {
  const jobId = `escalation:${data.ticketId}:${Date.now()}`;
  
  return await slaQueue.add(
    SlaJobType.ESCALATION,
    data,
    {
      jobId,
      delay: delayMs,
      priority: 1, // Normal priority
    }
  );
}

/**
 * Schedule both warning (75%) and escalation (100%) jobs for a ticket
 * 
 * @param ticketId Ticket identifier
 * @param tenantId Tenant identifier
 * @param targetTime SLA target time (ISO string)
 * @param slaMinutes Total SLA time in minutes
 * @returns Object with both job instances
 */
export async function scheduleSlaTasks(
  ticketId: string,
  tenantId: string,
  targetTime: string,
  slaMinutes: number
) {
  const now = Date.now();
  const target = new Date(targetTime).getTime();
  const totalMs = target - now;
  
  // Calculate 75% and 100% delays
  const warningDelayMs = Math.floor(totalMs * 0.75);
  const escalationDelayMs = totalMs;
  
  // Add both jobs
  const warningJob = await addWarningJob(
    {
      ticketId,
      tenantId,
      targetTime,
      warningThreshold: 0.75,
    },
    warningDelayMs
  );
  
  const escalationJob = await addEscalationJob(
    {
      ticketId,
      tenantId,
      targetTime,
      breachThreshold: 1.0,
    },
    escalationDelayMs
  );
  
  return {
    warningJob,
    escalationJob,
  };
}

/**
 * Remove all SLA jobs for a specific ticket
 * Useful when ticket is resolved or SLA is updated
 * 
 * @param ticketId Ticket identifier
 */
export async function cancelSlaJobs(ticketId: string) {
  const jobs = await slaQueue.getJobs(['waiting', 'delayed', 'active']);
  
  const ticketJobs = jobs.filter(job => 
    job.data.ticketId === ticketId
  );
  
  for (const job of ticketJobs) {
    await job.remove();
  }
  
  return ticketJobs.length;
}

/**
 * Get all delayed jobs for a ticket
 * 
 * @param ticketId Ticket identifier
 */
export async function getDelayedJobsForTicket(ticketId: string) {
  const delayedJobs = await slaQueue.getJobs(['delayed']);
  
  return delayedJobs.filter(job => 
    job.data.ticketId === ticketId
  );
}
