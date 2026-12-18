import {cloud} from './cloud';
import {
  ProjectReminderPreferences,
  ScheduledReminder,
  ItemReminderOverride,
  ReminderPreset,
} from '../types';

const REMINDER_PREFS_KEY = 'kith_reminder_preferences_v1';
const SCHEDULED_REMINDERS_KEY = 'kith_scheduled_reminders_v1';

const DEFAULT_PREFERENCES: ProjectReminderPreferences = {
  taskDeadlineReminder: '1d',
  milestoneReminder: '2d',
  meetingReminder: '1h',
  customMinutes: {
    task: 1440,
    milestone: 2880,
    meeting: 60,
  },
  browserNotificationsEnabled: false,
  timezone: typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' : 'UTC',
};

export class ReminderService {
  static getPreferences(): ProjectReminderPreferences {
    try {
      const stored = cloud.getItem(REMINDER_PREFS_KEY);
      if (!stored) return DEFAULT_PREFERENCES;
      return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) };
    } catch {
      return DEFAULT_PREFERENCES;
    }
  }

  static savePreferences(prefs: Partial<ProjectReminderPreferences>): ProjectReminderPreferences {
    const current = this.getPreferences();
    const updated: ProjectReminderPreferences = {
      ...current,
      ...prefs,
    };
    try {
      cloud.setItem(REMINDER_PREFS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save reminder preferences:', e);
    }
    return updated;
  }

  static getScheduledReminders(): ScheduledReminder[] {
    try {
      const stored = cloud.getItem(SCHEDULED_REMINDERS_KEY);
      if (!stored) return [];
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }

  static saveScheduledReminders(reminders: ScheduledReminder[]): void {
    try {
      cloud.setItem(SCHEDULED_REMINDERS_KEY, JSON.stringify(reminders));
    } catch (e) {
      console.error('Failed to save scheduled reminders:', e);
    }
  }

  static cancelReminder(itemId: string): void {
    const reminders = this.getScheduledReminders();
    const updated = reminders.filter((r) => r.itemId !== itemId);
    this.saveScheduledReminders(updated);
  }

  static getMinutesForPreset(preset: ReminderPreset, customMinutes?: number): number {
    switch (preset) {
      case '15m':
        return 15;
      case '30m':
        return 30;
      case '1h':
        return 60;
      case '1d':
        return 1440;
      case '2d':
        return 2880;
      case '1w':
        return 10080;
      case 'custom':
        return customMinutes && customMinutes > 0 ? customMinutes : 60;
      case 'none':
      default:
        return 0;
    }
  }

  static scheduleOrUpdateReminder(params: {
    itemType: 'task' | 'milestone' | 'meeting';
    itemId: string;
    projectId: string;
    title: string;
    targetDate: string;
    targetTime?: string;
    override?: ItemReminderOverride;
    isCompletedOrCancelled?: boolean;
  }): ScheduledReminder | null {
    if (params.isCompletedOrCancelled) {
      this.cancelReminder(params.itemId);
      return null;
    }

    const prefs = this.getPreferences();

    // Determine which preset to use
    let preset: ReminderPreset = 'none';
    let customMins: number | undefined;

    if (params.override) {
      if (!params.override.enabled || params.override.preset === 'none') {
        this.cancelReminder(params.itemId);
        return null;
      }
      preset = params.override.preset;
      customMins = params.override.customMinutes;
    } else {
      if (params.itemType === 'task') {
        preset = prefs.taskDeadlineReminder;
        customMins = prefs.customMinutes?.task;
      } else if (params.itemType === 'milestone') {
        preset = prefs.milestoneReminder;
        customMins = prefs.customMinutes?.milestone;
      } else if (params.itemType === 'meeting') {
        preset = prefs.meetingReminder;
        customMins = prefs.customMinutes?.meeting;
      }
    }

    if (preset === 'none') {
      this.cancelReminder(params.itemId);
      return null;
    }

    // Build ISO string for target date time
    let targetDateTimeStr = params.targetDate;
    if (params.targetTime) {
      targetDateTimeStr = `${params.targetDate}T${params.targetTime.length === 5 ? params.targetTime + ':00' : params.targetTime}`;
    } else {
      // Default to 09:00 AM on target date if time not given
      targetDateTimeStr = `${params.targetDate}T09:00:00`;
    }

    const targetDateObj = new Date(targetDateTimeStr);
    if (isNaN(targetDateObj.getTime())) {
      return null;
    }

    const minutesBefore = this.getMinutesForPreset(preset, customMins);
    const triggerDateObj = new Date(targetDateObj.getTime() - minutesBefore * 60 * 1000);

    const reminders = this.getScheduledReminders();
    const existingIndex = reminders.findIndex((r) => r.itemId === params.itemId);

    const reminder: ScheduledReminder = {
      id: existingIndex !== -1 ? reminders[existingIndex].id : `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemType: params.itemType,
      itemId: params.itemId,
      projectId: params.projectId,
      title: params.title,
      targetDateTime: targetDateObj.toISOString(),
      triggerDateTime: triggerDateObj.toISOString(),
      preset,
      status: 'pending',
    };

    if (existingIndex !== -1) {
      reminders[existingIndex] = reminder;
    } else {
      reminders.push(reminder);
    }

    this.saveScheduledReminders(reminders);
    return reminder;
  }

  static checkAndTriggerDueReminders(): ScheduledReminder[] {
    const reminders = this.getScheduledReminders();
    const now = new Date();
    const dueReminders: ScheduledReminder[] = [];
    let updated = false;

    reminders.forEach((r) => {
      if (r.status === 'pending') {
        const triggerTime = new Date(r.triggerDateTime);
        if (now >= triggerTime) {
          r.status = 'delivered';
          dueReminders.push(r);
          updated = true;

          // Attempt browser notification if permitted
          if (
            this.getPreferences().browserNotificationsEnabled &&
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            try {
              new Notification(`Reminder: ${r.title}`, {
                body: `${r.itemType.toUpperCase()} is scheduled for ${new Date(r.targetDateTime).toLocaleString()}`,
                icon: '/avatar.svg',
              });
            } catch (err) {
              console.warn('Failed to send native notification:', err);
            }
          }
        }
      }
    });

    if (updated) {
      this.saveScheduledReminders(reminders);
    }

    return dueReminders;
  }

  static dismissReminder(id: string): void {
    const reminders = this.getScheduledReminders();
    const index = reminders.findIndex((r) => r.id === id);
    if (index !== -1) {
      reminders[index].dismissed = true;
      this.saveScheduledReminders(reminders);
    }
  }

  static async requestNotificationPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false;
    }
    if (Notification.permission === 'granted') {
      return true;
    }
    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return false;
  }
}
