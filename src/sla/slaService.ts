/**
 * SLA Service - Manages SLA tracking with pause/resume on hold state
 */

export interface SlaTracking {
  id: string;
  ticketId: string;
  tenantId: string;
  targetTime: Date;
  startTime: Date;
  pausedAt: Date | null;
  totalPausedMs: number;
  status: 'active' | 'paused' | 'completed' | 'breached';
  createdAt: Date;
  updatedAt: Date;
}

export interface TicketStatus {
  ticketId: string;
  status: string;
  previousStatus?: string;
  updatedAt: Date;
}

/**
 * In-memory storage for SLA tracking (replace with database in production)
 */
const slaTrackingStore = new Map<string, SlaTracking>();

/**
 * Calculate elapsed business time for a ticket, excluding paused time
 * 
 * @param tracking SLA tracking record
 * @param currentTime Current timestamp (for testing)
 * @returns Elapsed milliseconds (excluding paused periods)
 */
export function calculateElapsedTime(
  tracking: SlaTracking,
  currentTime: Date = new Date()
): number {
  const start = tracking.startTime.getTime();
  const current = currentTime.getTime();
  
  // If currently paused, calculate up to pause time
  if (tracking.status === 'paused' && tracking.pausedAt) {
    const pauseTime = tracking.pausedAt.getTime();
    return pauseTime - start - tracking.totalPausedMs;
  }
  
  // If active, calculate up to current time
  return current - start - tracking.totalPausedMs;
}

/**
 * Calculate time remaining until SLA breach
 * 
 * @param tracking SLA tracking record
 * @param currentTime Current timestamp (for testing)
 * @returns Remaining milliseconds (negative if breached)
 */
export function calculateTimeRemaining(
  tracking: SlaTracking,
  currentTime: Date = new Date()
): number {
  const target = tracking.targetTime.getTime();
  const elapsed = calculateElapsedTime(tracking, currentTime);
  const start = tracking.startTime.getTime();
  
  return target - (start + elapsed);
}

/**
 * Create a new SLA tracking record
 * 
 * @param ticketId Ticket identifier
 * @param tenantId Tenant identifier
 * @param targetTime SLA target time
 * @param startTime Ticket creation time
 * @returns SLA tracking record
 */
export function createSlaTracking(
  ticketId: string,
  tenantId: string,
  targetTime: Date,
  startTime: Date = new Date()
): SlaTracking {
  const tracking: SlaTracking = {
    id: `sla-${ticketId}-${Date.now()}`,
    ticketId,
    tenantId,
    targetTime,
    startTime,
    pausedAt: null,
    totalPausedMs: 0,
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  
  slaTrackingStore.set(ticketId, tracking);
  return tracking;
}

/**
 * Get SLA tracking for a ticket
 * 
 * @param ticketId Ticket identifier
 * @returns SLA tracking record or null if not found
 */
export function getSlaTracking(ticketId: string): SlaTracking | null {
  return slaTrackingStore.get(ticketId) || null;
}

/**
 * Pause SLA clock when ticket goes on hold
 * 
 * @param ticketId Ticket identifier
 * @param pauseTime Time when paused (defaults to now)
 * @returns Updated tracking record
 */
export function pauseSlaClock(
  ticketId: string,
  pauseTime: Date = new Date()
): SlaTracking {
  const tracking = slaTrackingStore.get(ticketId);
  
  if (!tracking) {
    throw new Error(`SLA tracking not found for ticket ${ticketId}`);
  }
  
  // Don't pause if already paused
  if (tracking.status === 'paused') {
    console.log(`[SLA] Clock already paused for ticket ${ticketId}`);
    return tracking;
  }
  
  // Don't pause if completed or breached
  if (tracking.status === 'completed' || tracking.status === 'breached') {
    console.log(`[SLA] Cannot pause clock for ${tracking.status} ticket ${ticketId}`);
    return tracking;
  }
  
  tracking.pausedAt = pauseTime;
  tracking.status = 'paused';
  tracking.updatedAt = new Date();
  
  console.log(`[SLA] ⏸️  Clock paused for ticket ${ticketId} at ${pauseTime.toISOString()}`);
  
  slaTrackingStore.set(ticketId, tracking);
  return tracking;
}

/**
 * Resume SLA clock when ticket leaves on-hold state
 * 
 * @param ticketId Ticket identifier
 * @param resumeTime Time when resumed (defaults to now)
 * @returns Updated tracking record
 */
export function resumeSlaClock(
  ticketId: string,
  resumeTime: Date = new Date()
): SlaTracking {
  const tracking = slaTrackingStore.get(ticketId);
  
  if (!tracking) {
    throw new Error(`SLA tracking not found for ticket ${ticketId}`);
  }
  
  // Can only resume if currently paused
  if (tracking.status !== 'paused') {
    console.log(`[SLA] Clock not paused for ticket ${ticketId}, cannot resume`);
    return tracking;
  }
  
  if (!tracking.pausedAt) {
    throw new Error(`Tracking is paused but pausedAt is null for ticket ${ticketId}`);
  }
  
  // Calculate paused duration and add to total
  const pausedDuration = resumeTime.getTime() - tracking.pausedAt.getTime();
  tracking.totalPausedMs += pausedDuration;
  
  // Reset pause state
  tracking.pausedAt = null;
  tracking.status = 'active';
  tracking.updatedAt = new Date();
  
  console.log(
    `[SLA] ▶️  Clock resumed for ticket ${ticketId} at ${resumeTime.toISOString()} ` +
    `(paused for ${pausedDuration}ms, total paused: ${tracking.totalPausedMs}ms)`
  );
  
  slaTrackingStore.set(ticketId, tracking);
  return tracking;
}

/**
 * Handle ticket status change and update SLA clock accordingly
 * 
 * @param ticketId Ticket identifier
 * @param newStatus New ticket status
 * @param previousStatus Previous ticket status
 * @param timestamp Time of status change
 * @returns Updated tracking record or null if no tracking exists
 */
export function handleTicketStatusChange(
  ticketId: string,
  newStatus: string,
  previousStatus: string,
  timestamp: Date = new Date()
): SlaTracking | null {
  const tracking = getSlaTracking(ticketId);
  
  if (!tracking) {
    console.log(`[SLA] No tracking found for ticket ${ticketId}`);
    return null;
  }
  
  // Going on hold - pause clock
  if (newStatus === 'on-hold' && previousStatus !== 'on-hold') {
    return pauseSlaClock(ticketId, timestamp);
  }
  
  // Leaving hold - resume clock
  if (previousStatus === 'on-hold' && newStatus !== 'on-hold') {
    return resumeSlaClock(ticketId, timestamp);
  }
  
  // Ticket resolved - mark as completed
  if (newStatus === 'resolved' || newStatus === 'closed') {
    tracking.status = 'completed';
    tracking.updatedAt = timestamp;
    slaTrackingStore.set(ticketId, tracking);
    console.log(`[SLA] ✅ SLA tracking completed for ticket ${ticketId}`);
  }
  
  return tracking;
}

/**
 * Check if SLA is breached
 * 
 * @param tracking SLA tracking record
 * @param currentTime Current timestamp (for testing)
 * @returns True if breached, false otherwise
 */
export function isBreached(
  tracking: SlaTracking,
  currentTime: Date = new Date()
): boolean {
  if (tracking.status === 'completed') {
    return false;
  }
  
  const remaining = calculateTimeRemaining(tracking, currentTime);
  return remaining < 0;
}

/**
 * Get SLA percentage (how much time has elapsed)
 * 
 * @param tracking SLA tracking record
 * @param currentTime Current timestamp (for testing)
 * @returns Percentage (0-100+), over 100 means breached
 */
export function getSlaPercentage(
  tracking: SlaTracking,
  currentTime: Date = new Date()
): number {
  const totalTime = tracking.targetTime.getTime() - tracking.startTime.getTime();
  const elapsed = calculateElapsedTime(tracking, currentTime);
  
  return (elapsed / totalTime) * 100;
}

/**
 * Clear all SLA tracking (for testing)
 */
export function clearSlaTracking(): void {
  slaTrackingStore.clear();
}
