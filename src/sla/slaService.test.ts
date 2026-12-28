import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  createSlaTracking,
  getSlaTracking,
  pauseSlaClock,
  resumeSlaClock,
  handleTicketStatusChange,
  calculateElapsedTime,
  calculateTimeRemaining,
  isBreached,
  getSlaPercentage,
  clearSlaTracking,
} from './slaService.js';

describe('SLA Clock Pause and Resume', () => {
  beforeEach(() => {
    // Clear any existing tracking
    clearSlaTracking();
    
    // Use fake timers
    vi.useFakeTimers();
  });
  
  afterEach(() => {
    vi.useRealTimers();
    clearSlaTracking();
  });
  
  describe('SLA Clock Does Not Move While On Hold', () => {
    it('should not accumulate time while ticket is on hold', () => {
      // Set initial time: Monday 10:00 AM
      const startTime = new Date('2026-12-21T10:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-001';
      const tenantId = 'tenant-001';
      
      // SLA target: 4 hours from now (2:00 PM)
      const targetTime = new Date('2026-12-21T14:00:00Z');
      
      // Create SLA tracking
      const tracking = createSlaTracking(ticketId, tenantId, targetTime, startTime);
      expect(tracking.status).toBe('active');
      expect(tracking.pausedAt).toBeNull();
      expect(tracking.totalPausedMs).toBe(0);
      
      // Advance 1 hour (11:00 AM) - clock should be running
      vi.advanceTimersByTime(60 * 60 * 1000); // 1 hour
      let currentTime = new Date();
      let elapsed = calculateElapsedTime(tracking, currentTime);
      
      expect(elapsed).toBe(60 * 60 * 1000); // 1 hour elapsed
      expect(getSlaPercentage(tracking, currentTime)).toBeCloseTo(25, 1); // 25% of 4 hours
      
      // Put ticket on hold at 11:00 AM
      const pauseTime = new Date();
      pauseSlaClock(ticketId, pauseTime);
      
      const pausedTracking = getSlaTracking(ticketId);
      expect(pausedTracking?.status).toBe('paused');
      expect(pausedTracking?.pausedAt?.toISOString()).toBe(pauseTime.toISOString());
      
      // Advance another 2 hours (1:00 PM) - clock should NOT move
      vi.advanceTimersByTime(2 * 60 * 60 * 1000); // 2 hours
      currentTime = new Date();
      
      // Elapsed time should still be 1 hour (time before pause)
      elapsed = calculateElapsedTime(pausedTracking!, currentTime);
      expect(elapsed).toBe(60 * 60 * 1000); // Still 1 hour
      
      // Percentage should still be 25%
      const percentage = getSlaPercentage(pausedTracking!, currentTime);
      expect(percentage).toBeCloseTo(25, 1);
      
      // SLA should NOT be breached yet (even though we're past 2 PM)
      currentTime = new Date('2026-12-21T15:00:00Z'); // 3:00 PM
      vi.setSystemTime(currentTime);
      
      const breached = isBreached(pausedTracking!, currentTime);
      expect(breached).toBe(false); // Not breached because clock was paused
      
      // Time remaining should still account for paused time
      const remaining = calculateTimeRemaining(pausedTracking!, currentTime);
      expect(remaining).toBeGreaterThan(0); // Still have time left
    });
    
    it('should handle multiple pause periods correctly', () => {
      const startTime = new Date('2026-12-21T09:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-multi-pause';
      const targetTime = new Date('2026-12-21T13:00:00Z'); // 4 hour SLA
      
      const tracking = createSlaTracking(ticketId, 'tenant-001', targetTime, startTime);
      
      // Run for 30 minutes
      vi.advanceTimersByTime(30 * 60 * 1000);
      let elapsed = calculateElapsedTime(tracking);
      expect(elapsed).toBe(30 * 60 * 1000);
      
      // First pause - 30 minutes on hold
      pauseSlaClock(ticketId);
      vi.advanceTimersByTime(30 * 60 * 1000);
      elapsed = calculateElapsedTime(getSlaTracking(ticketId)!);
      expect(elapsed).toBe(30 * 60 * 1000); // Still 30 min
      
      // Resume - run for 1 hour
      resumeSlaClock(ticketId);
      vi.advanceTimersByTime(60 * 60 * 1000);
      elapsed = calculateElapsedTime(getSlaTracking(ticketId)!);
      expect(elapsed).toBe(90 * 60 * 1000); // 30 + 60 = 90 min
      
      // Second pause - 1 hour on hold
      pauseSlaClock(ticketId);
      vi.advanceTimersByTime(60 * 60 * 1000);
      elapsed = calculateElapsedTime(getSlaTracking(ticketId)!);
      expect(elapsed).toBe(90 * 60 * 1000); // Still 90 min
      
      // Resume - run for 30 minutes
      resumeSlaClock(ticketId);
      vi.advanceTimersByTime(30 * 60 * 1000);
      elapsed = calculateElapsedTime(getSlaTracking(ticketId)!);
      expect(elapsed).toBe(120 * 60 * 1000); // 90 + 30 = 120 min
      
      // Total paused time should be 90 minutes (30 + 60)
      const finalTracking = getSlaTracking(ticketId)!;
      expect(finalTracking.totalPausedMs).toBe(90 * 60 * 1000);
    });
  });
  
  describe('SLA Clock Resumes After Leaving On-Hold', () => {
    it('should resume time accumulation when ticket leaves on-hold state', () => {
      // Set initial time: Monday 9:00 AM
      const startTime = new Date('2026-12-21T09:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-002';
      const tenantId = 'tenant-001';
      
      // SLA target: 4 hours from now (1:00 PM)
      const targetTime = new Date('2026-12-21T13:00:00Z');
      
      // Create SLA tracking
      const tracking = createSlaTracking(ticketId, tenantId, targetTime, startTime);
      
      // Advance 1 hour (10:00 AM)
      vi.advanceTimersByTime(60 * 60 * 1000);
      let currentTime = new Date();
      let elapsed = calculateElapsedTime(tracking, currentTime);
      expect(elapsed).toBe(60 * 60 * 1000); // 1 hour
      
      // Put on hold at 10:00 AM
      pauseSlaClock(ticketId, currentTime);
      
      // Stay on hold for 2 hours (until 12:00 PM)
      vi.advanceTimersByTime(2 * 60 * 60 * 1000);
      currentTime = new Date();
      
      // Elapsed should still be 1 hour
      elapsed = calculateElapsedTime(getSlaTracking(ticketId)!, currentTime);
      expect(elapsed).toBe(60 * 60 * 1000);
      
      // Resume at 12:00 PM
      const resumeTime = new Date();
      resumeSlaClock(ticketId, resumeTime);
      
      const resumedTracking = getSlaTracking(ticketId)!;
      expect(resumedTracking.status).toBe('active');
      expect(resumedTracking.pausedAt).toBeNull();
      expect(resumedTracking.totalPausedMs).toBe(2 * 60 * 60 * 1000); // 2 hours paused
      
      // Advance 1 more hour (1:00 PM)
      vi.advanceTimersByTime(60 * 60 * 1000);
      currentTime = new Date();
      
      // Now elapsed should be 2 hours (1 hour before pause + 1 hour after resume)
      elapsed = calculateElapsedTime(resumedTracking, currentTime);
      expect(elapsed).toBe(2 * 60 * 60 * 1000); // 2 hours active time
      
      // Percentage should be 50% (2 hours of 4 hours)
      const percentage = getSlaPercentage(resumedTracking, currentTime);
      expect(percentage).toBeCloseTo(50, 1);
      
      // Continue for 2 more hours (3:00 PM)
      vi.advanceTimersByTime(2 * 60 * 60 * 1000);
      currentTime = new Date();
      
      // Total elapsed should be 4 hours active time
      elapsed = calculateElapsedTime(resumedTracking, currentTime);
      expect(elapsed).toBe(4 * 60 * 60 * 1000);
      
      // Should be breached now (100% of SLA time used)
      const breached = isBreached(resumedTracking, currentTime);
      expect(breached).toBe(true);
      
      // Even though wall clock time is 6 hours (9 AM to 3 PM),
      // SLA time is only 4 hours (excluding 2 hours on hold)
    });
    
    it('should correctly calculate time remaining after resume', () => {
      const startTime = new Date('2026-12-21T10:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-003';
      const targetTime = new Date('2026-12-21T14:00:00Z'); // 4 hour SLA
      
      createSlaTracking(ticketId, 'tenant-001', targetTime, startTime);
      
      // Run for 1 hour
      vi.advanceTimersByTime(60 * 60 * 1000);
      
      // Pause for 3 hours
      pauseSlaClock(ticketId);
      vi.advanceTimersByTime(3 * 60 * 60 * 1000);
      
      // Resume
      resumeSlaClock(ticketId);
      
      // Check time remaining
      const tracking = getSlaTracking(ticketId)!;
      let remaining = calculateTimeRemaining(tracking);
      
      // Should have 3 hours remaining (4 hour SLA - 1 hour used)
      expect(remaining).toBeCloseTo(3 * 60 * 60 * 1000, -4); // Within 10 seconds
      
      // Run for 2 more hours
      vi.advanceTimersByTime(2 * 60 * 60 * 1000);
      remaining = calculateTimeRemaining(tracking);
      
      // Should have 1 hour remaining
      expect(remaining).toBeCloseTo(1 * 60 * 60 * 1000, -4);
      
      // Not breached yet
      expect(isBreached(tracking)).toBe(false);
    });
  });
  
  describe('Ticket Status Change Integration', () => {
    it('should automatically pause when status changes to on-hold', () => {
      const startTime = new Date('2026-12-21T10:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-status-001';
      const targetTime = new Date('2026-12-21T14:00:00Z');
      
      createSlaTracking(ticketId, 'tenant-001', targetTime, startTime);
      
      // Run for 30 minutes
      vi.advanceTimersByTime(30 * 60 * 1000);
      
      // Change status to on-hold
      const statusChangeTime = new Date();
      const updated = handleTicketStatusChange(
        ticketId,
        'on-hold',
        'open',
        statusChangeTime
      );
      
      expect(updated?.status).toBe('paused');
      expect(updated?.pausedAt?.toISOString()).toBe(statusChangeTime.toISOString());
      
      // Advance time - should not accumulate
      vi.advanceTimersByTime(60 * 60 * 1000);
      const elapsed = calculateElapsedTime(updated!);
      expect(elapsed).toBe(30 * 60 * 1000); // Still 30 min
    });
    
    it('should automatically resume when status changes from on-hold', () => {
      const startTime = new Date('2026-12-21T10:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-status-002';
      const targetTime = new Date('2026-12-21T14:00:00Z');
      
      createSlaTracking(ticketId, 'tenant-001', targetTime, startTime);
      
      // Run then pause
      vi.advanceTimersByTime(30 * 60 * 1000);
      handleTicketStatusChange(ticketId, 'on-hold', 'open');
      
      // Stay on hold
      vi.advanceTimersByTime(60 * 60 * 1000);
      
      // Change status from on-hold to in-progress
      const resumeTime = new Date();
      const updated = handleTicketStatusChange(
        ticketId,
        'in-progress',
        'on-hold',
        resumeTime
      );
      
      expect(updated?.status).toBe('active');
      expect(updated?.pausedAt).toBeNull();
      expect(updated?.totalPausedMs).toBe(60 * 60 * 1000);
      
      // Advance - should accumulate again
      vi.advanceTimersByTime(30 * 60 * 1000);
      const elapsed = calculateElapsedTime(updated!);
      expect(elapsed).toBe(60 * 60 * 1000); // 30 + 30 = 60 min
    });
    
    it('should not pause if status changes but not to on-hold', () => {
      const startTime = new Date('2026-12-21T10:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-status-003';
      const targetTime = new Date('2026-12-21T14:00:00Z');
      
      createSlaTracking(ticketId, 'tenant-001', targetTime, startTime);
      
      // Change from open to in-progress (should not pause)
      handleTicketStatusChange(ticketId, 'in-progress', 'open');
      
      const tracking = getSlaTracking(ticketId)!;
      expect(tracking.status).toBe('active');
      expect(tracking.pausedAt).toBeNull();
    });
    
    it('should mark as completed when ticket is resolved', () => {
      const startTime = new Date('2026-12-21T10:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-status-004';
      const targetTime = new Date('2026-12-21T14:00:00Z');
      
      createSlaTracking(ticketId, 'tenant-001', targetTime, startTime);
      
      // Resolve ticket
      const updated = handleTicketStatusChange(ticketId, 'resolved', 'in-progress');
      
      expect(updated?.status).toBe('completed');
    });
  });
  
  describe('Edge Cases', () => {
    it('should handle pausing an already paused ticket', () => {
      const startTime = new Date('2026-12-21T10:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-edge-001';
      const targetTime = new Date('2026-12-21T14:00:00Z');
      
      createSlaTracking(ticketId, 'tenant-001', targetTime, startTime);
      
      // Pause once
      pauseSlaClock(ticketId);
      const firstPause = getSlaTracking(ticketId)!;
      const firstPauseTime = firstPause.pausedAt;
      
      // Try to pause again
      vi.advanceTimersByTime(60 * 60 * 1000);
      pauseSlaClock(ticketId);
      const secondPause = getSlaTracking(ticketId)!;
      
      // Pause time should not change
      expect(secondPause.pausedAt?.toISOString()).toBe(firstPauseTime?.toISOString());
    });
    
    it('should not resume if ticket is not paused', () => {
      const startTime = new Date('2026-12-21T10:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-edge-002';
      const targetTime = new Date('2026-12-21T14:00:00Z');
      
      createSlaTracking(ticketId, 'tenant-001', targetTime, startTime);
      
      // Try to resume without pausing
      const tracking = resumeSlaClock(ticketId);
      
      // Should remain active
      expect(tracking.status).toBe('active');
      expect(tracking.totalPausedMs).toBe(0);
    });
    
    it('should handle very long pause periods', () => {
      const startTime = new Date('2026-12-21T10:00:00Z');
      vi.setSystemTime(startTime);
      
      const ticketId = 'ticket-edge-003';
      const targetTime = new Date('2026-12-21T14:00:00Z'); // 4 hour SLA
      
      createSlaTracking(ticketId, 'tenant-001', targetTime, startTime);
      
      // Run for 1 hour
      vi.advanceTimersByTime(60 * 60 * 1000);
      
      // Pause for 7 days
      pauseSlaClock(ticketId);
      vi.advanceTimersByTime(7 * 24 * 60 * 60 * 1000);
      
      // Resume
      resumeSlaClock(ticketId);
      const tracking = getSlaTracking(ticketId)!;
      
      // Should still have 3 hours of SLA remaining
      const remaining = calculateTimeRemaining(tracking);
      expect(remaining).toBeCloseTo(3 * 60 * 60 * 1000, -4);
      
      // Not breached despite wall-clock time
      expect(isBreached(tracking)).toBe(false);
    });
  });
});
