import {Account} from '../../Account';
import React, { useState } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import {
  Settings,
  Download,
  Upload,
  RefreshCw,
  Sun,
  Moon,
  ShieldCheck,
  CheckCircle,
  Database,
  FileSpreadsheet,
  Bell,
  Clock,
  Calendar,
  Check,
  AlertCircle,
  Volume2,
} from 'lucide-react';
import { ReminderPreset } from '../../types';
import { ReminderService } from '../../services/reminderService';

export const SettingsView: React.FC = () => {
  const {
    theme,
    toggleTheme,
    exportAllData,
    exportPeopleCSV,
    importData,
    resetToDefaultData,
    people,
    projects,
    organizations,
    interactions,
    reminderPreferences,
    updateReminderPreferences,
  } = useNetwork();

  const [section,change]=useState('Account');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [notificationStatusMsg, setNotificationStatusMsg] = useState<string | null>(null);

  const handleToggleNotifications = async () => {
    if (!reminderPreferences.browserNotificationsEnabled) {
      const granted = await ReminderService.requestNotificationPermission();
      if (granted) {
        updateReminderPreferences({ browserNotificationsEnabled: true });
        setNotificationStatusMsg('Browser notifications enabled successfully!');
      } else {
        setNotificationStatusMsg('Notification permission was blocked in browser settings.');
      }
    } else {
      updateReminderPreferences({ browserNotificationsEnabled: false });
      setNotificationStatusMsg('Browser notifications disabled.');
    }
    setTimeout(() => setNotificationStatusMsg(null), 3000);
  };

  const handleDownloadJSON = () => {
    const jsonStr = exportAllData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tapconnet-network-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCSV = () => {
    const csvStr = exportPeopleCSV();
    const blob = new Blob([csvStr], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tapconnet-people-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if(file.size>10000000){setImportStatus('Backup exceeds the 10 MB import limit.');return}
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if(!confirm('Replace records with this backup? Export your existing records first.'))return;
      const res = importData(content);
      if (res.success) {
        setImportStatus('Backup loaded. Check the save status before leaving.');
      } else {
        setImportStatus(`Import error: ${res.error}`);
      }
      setTimeout(() => setImportStatus(null), 3500);
    };
    reader.readAsText(file);
  };

  const handleResetData = () => {
    if (
      window.confirm(
        'Are you sure you want to reset all data back to the default realistic demo dataset? Your custom modifications will be cleared.'
      )
    ) {
      if (window.prompt('Type REPLACE to confirm the loss of your current records.')!=='REPLACE')return;
      resetToDefaultData();
      alert('Sample records loaded.');
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
          TapConnet
        </span>
        <h1 className="font-serif text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC] mt-0.5">
          Settings
        </h1>
        <p className="text-xs text-[#737B75] dark:text-[#9DA6A0] mt-1">
          Manage your account and workspace.
        </p>
      </div>

      <div className="tabs">{['Account','Appearance','Reminders','Data'].map(t=><button key={t} aria-pressed={section===t} onClick={()=>change(t)}>{t}</button>)}</div>
      {section==='Account'&&<Account/>}
      {section==='Data'&&<>
      {importStatus && (
        <div className="p-3 bg-[#E6EEE7] dark:bg-[#222A25] text-[#244B3B] dark:text-[#A9D1B4] rounded-xl text-xs flex items-center gap-2 border border-[#244B3B]/30">
          <CheckCircle className="w-4 h-4" />
          <span>{importStatus}</span>
        </div>
      )}

      {/* Database Statistics */}
      <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[#244B3B] dark:text-[#A9D1B4]" />
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
            Database Status & Storage
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139]">
            <span className="text-[#737B75] dark:text-[#9DA6A0] block text-[11px]">People Records</span>
            <span className="font-serif text-2xl font-normal text-[#202723] dark:text-[#F1F2EC] mt-1 block">
              {people.length}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139]">
            <span className="text-[#737B75] dark:text-[#9DA6A0] block text-[11px]">Projects</span>
            <span className="font-serif text-2xl font-normal text-[#202723] dark:text-[#F1F2EC] mt-1 block">
              {projects.length}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139]">
            <span className="text-[#737B75] dark:text-[#9DA6A0] block text-[11px]">Organizations</span>
            <span className="font-serif text-2xl font-normal text-[#202723] dark:text-[#F1F2EC] mt-1 block">
              {organizations.length}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139]">
            <span className="text-[#737B75] dark:text-[#9DA6A0] block text-[11px]">Logged Interactions</span>
            <span className="font-serif text-2xl font-normal text-[#202723] dark:text-[#F1F2EC] mt-1 block">
              {interactions.length}
            </span>
          </div>
        </div>
      </div>

      {/* Import & Export */}
      <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
          Backup and restore
        </h2>
        <p className="text-xs text-[#737B75] dark:text-[#9DA6A0] leading-relaxed">
          Your personal relationships and notes belong exclusively to you. You can export complete backups in standard JSON or CSV at any time, or restore your ecosystem from a previous file.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={handleDownloadJSON}
            className="flex items-center gap-2 px-4 py-2 bg-[#244B3B] hover:bg-[#1B382C] text-white rounded-xl text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Full Backup (JSON)</span>
          </button>

          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-2 px-4 py-2 border border-[#E6E5DF] dark:border-[#2A352E] text-[#202723] dark:text-[#F1F2EC] rounded-xl text-xs font-semibold hover:bg-[#F6F5F1] dark:hover:bg-[#222A25] transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#527563]" />
            <span>Export People (CSV)</span>
          </button>

          <label className="flex items-center gap-2 px-4 py-2 border border-[#E6E5DF] dark:border-[#2A352E] text-[#202723] dark:text-[#F1F2EC] rounded-xl text-xs font-semibold hover:bg-[#F6F5F1] dark:hover:bg-[#222A25] transition-colors cursor-pointer">
            <Upload className="w-4 h-4 text-[#527563]" />
            <span>Import Backup (JSON)</span>
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      </>}
      {section==='Reminders'&&<>
      {/* Centralized Project Reminder Preferences */}
      <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#244B3B] dark:text-[#A9D1B4]" />
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
              Project Reminder Preferences & Timing
            </h2>
          </div>
          <span className="text-[11px] font-mono text-[#737B75] bg-[#F6F5F1] dark:bg-[#222A25] px-2.5 py-0.5 rounded-md border border-[#E6E5DF] dark:border-[#354139]">
            Timezone: {reminderPreferences.timezone || 'Local'}
          </span>
        </div>

        <p className="text-xs text-[#737B75] dark:text-[#9DA6A0] leading-relaxed">
          Configure default automated alert timing for project deadlines, milestones, and upcoming team meetings. Individual tasks, milestones, or meetings can override these defaults.
        </p>

        {notificationStatusMsg && (
          <div className="p-2.5 bg-[#E6EEE7] dark:bg-[#222A25] text-[#244B3B] dark:text-[#A9D1B4] rounded-xl text-xs flex items-center gap-2 border border-[#244B3B]/30">
            <Volume2 className="w-3.5 h-3.5 text-[#244B3B] dark:text-[#A9D1B4]" />
            <span>{notificationStatusMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1">
          {/* Task Deadlines Default */}
          <div className="p-4 rounded-xl bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] space-y-2">
            <div className="flex items-center justify-between font-semibold text-[#202723] dark:text-[#F1F2EC]">
              <span>Task Deadlines</span>
              <Clock className="w-3.5 h-3.5 text-[#527563]" />
            </div>
            <p className="text-[11px] text-[#737B75] dark:text-[#9DA6A0]">
              Default alert interval before a task due date:
            </p>
            <select
              value={reminderPreferences.taskDeadlineReminder}
              onChange={(e) =>
                updateReminderPreferences({
                  taskDeadlineReminder: e.target.value as ReminderPreset,
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6E5DF] dark:border-[#354139] bg-white dark:bg-[#1D231F] text-[#202723] dark:text-[#F1F2EC] text-xs font-medium focus:ring-1 focus:ring-[#244B3B]"
            >
              <option value="none">At the scheduled time / None</option>
              <option value="15m">15 minutes before</option>
              <option value="30m">30 minutes before</option>
              <option value="1h">1 hour before</option>
              <option value="1d">1 day before</option>
              <option value="2d">2 days before</option>
              <option value="1w">1 week before</option>
              <option value="custom">Custom interval</option>
            </select>
            {reminderPreferences.taskDeadlineReminder === 'custom' && (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="number"
                  min="5"
                  max="10080"
                  value={reminderPreferences.customMinutes?.task || 1440}
                  onChange={(e) =>
                    updateReminderPreferences({
                      customMinutes: {
                        ...reminderPreferences.customMinutes,
                        task: parseInt(e.target.value, 10) || 60,
                      },
                    })
                  }
                  className="w-20 px-2 py-1 rounded border border-[#E6E5DF] dark:border-[#354139] bg-white dark:bg-[#1D231F] text-xs font-mono"
                />
                <span className="text-[10px] text-[#737B75]">minutes before</span>
              </div>
            )}
          </div>

          {/* Milestones Default */}
          <div className="p-4 rounded-xl bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] space-y-2">
            <div className="flex items-center justify-between font-semibold text-[#202723] dark:text-[#F1F2EC]">
              <span>Project Milestones</span>
              <Calendar className="w-3.5 h-3.5 text-[#527563]" />
            </div>
            <p className="text-[11px] text-[#737B75] dark:text-[#9DA6A0]">
              Default alert interval before a milestone deadline:
            </p>
            <select
              value={reminderPreferences.milestoneReminder}
              onChange={(e) =>
                updateReminderPreferences({
                  milestoneReminder: e.target.value as ReminderPreset,
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6E5DF] dark:border-[#354139] bg-white dark:bg-[#1D231F] text-[#202723] dark:text-[#F1F2EC] text-xs font-medium focus:ring-1 focus:ring-[#244B3B]"
            >
              <option value="none">At the scheduled time / None</option>
              <option value="15m">15 minutes before</option>
              <option value="30m">30 minutes before</option>
              <option value="1h">1 hour before</option>
              <option value="1d">1 day before</option>
              <option value="2d">2 days before</option>
              <option value="1w">1 week before</option>
              <option value="custom">Custom interval</option>
            </select>
            {reminderPreferences.milestoneReminder === 'custom' && (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="number"
                  min="5"
                  max="10080"
                  value={reminderPreferences.customMinutes?.milestone || 2880}
                  onChange={(e) =>
                    updateReminderPreferences({
                      customMinutes: {
                        ...reminderPreferences.customMinutes,
                        milestone: parseInt(e.target.value, 10) || 60,
                      },
                    })
                  }
                  className="w-20 px-2 py-1 rounded border border-[#E6E5DF] dark:border-[#354139] bg-white dark:bg-[#1D231F] text-xs font-mono"
                />
                <span className="text-[10px] text-[#737B75]">minutes before</span>
              </div>
            )}
          </div>

          {/* Project Meetings Default */}
          <div className="p-4 rounded-xl bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] space-y-2">
            <div className="flex items-center justify-between font-semibold text-[#202723] dark:text-[#F1F2EC]">
              <span>Project Meetings</span>
              <Bell className="w-3.5 h-3.5 text-[#527563]" />
            </div>
            <p className="text-[11px] text-[#737B75] dark:text-[#9DA6A0]">
              Default alert interval before a scheduled meeting:
            </p>
            <select
              value={reminderPreferences.meetingReminder}
              onChange={(e) =>
                updateReminderPreferences({
                  meetingReminder: e.target.value as ReminderPreset,
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6E5DF] dark:border-[#354139] bg-white dark:bg-[#1D231F] text-[#202723] dark:text-[#F1F2EC] text-xs font-medium focus:ring-1 focus:ring-[#244B3B]"
            >
              <option value="none">At the scheduled time / None</option>
              <option value="15m">15 minutes before</option>
              <option value="30m">30 minutes before</option>
              <option value="1h">1 hour before</option>
              <option value="1d">1 day before</option>
              <option value="2d">2 days before</option>
              <option value="1w">1 week before</option>
              <option value="custom">Custom interval</option>
            </select>
            {reminderPreferences.meetingReminder === 'custom' && (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="number"
                  min="5"
                  max="10080"
                  value={reminderPreferences.customMinutes?.meeting || 60}
                  onChange={(e) =>
                    updateReminderPreferences({
                      customMinutes: {
                        ...reminderPreferences.customMinutes,
                        meeting: parseInt(e.target.value, 10) || 60,
                      },
                    })
                  }
                  className="w-20 px-2 py-1 rounded border border-[#E6E5DF] dark:border-[#354139] bg-white dark:bg-[#1D231F] text-xs font-mono"
                />
                <span className="text-[10px] text-[#737B75]">minutes before</span>
              </div>
            )}
          </div>
        </div>

        {/* Browser Notifications & Channel Controls */}
        <div className="pt-2 border-t border-[#E6E5DF] dark:border-[#2A352E] flex items-center justify-between flex-wrap gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC] flex items-center gap-1.5">
              <span>Browser Push Notifications</span>
              {reminderPreferences.browserNotificationsEnabled ? (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E6EEE7] text-[#244B3B] dark:bg-[#222A25] dark:text-[#A9D1B4] font-semibold">
                  Active
                </span>
              ) : (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F0EFEA] text-[#737B75] dark:bg-[#222A25] dark:text-[#9DA6A0]">
                  Off
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#737B75] dark:text-[#9DA6A0]">
              Shows alerts on supported browsers while TapConnet is open.
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleNotifications}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              reminderPreferences.browserNotificationsEnabled
                ? 'bg-[#F0EFEA] dark:bg-[#222A25] text-[#202723] dark:text-[#F1F2EC] border border-[#E6E5DF] dark:border-[#354139]'
                : 'bg-[#244B3B] hover:bg-[#1B382C] text-white shadow-xs'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>
              {reminderPreferences.browserNotificationsEnabled
                ? 'Disable Browser Notifications'
                : 'Enable Browser Notifications'}
            </span>
          </button>
        </div>

        {/* Real-time Scheduled Reminders Status */}
        {(() => {
          const scheduled = ReminderService.getScheduledReminders();
          const pending = scheduled.filter((s) => s.status === 'pending');
          return (
            <div className="p-3 rounded-xl bg-[#F6F5F1] dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] text-xs flex items-center justify-between flex-wrap gap-2">
              <span className="text-[#737B75] dark:text-[#9DA6A0]">
                Scheduled Queue:{' '}
                <strong className="text-[#202723] dark:text-[#F1F2EC] font-mono">
                  {pending.length} pending alert{pending.length !== 1 ? 's' : ''}
                </strong>
                {scheduled.length > pending.length && (
                  <span className="text-[#737B75] ml-1">
                    ({scheduled.length - pending.length} delivered/archived)
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => {
                  const due = ReminderService.checkAndTriggerDueReminders();
                  setNotificationStatusMsg(
                    due.length > 0
                      ? `Triggered ${due.length} due alert(s)!`
                      : 'All reminder schedules are up-to-date. None due right now.'
                  );
                  setTimeout(() => setNotificationStatusMsg(null), 3000);
                }}
                className="text-[11px] text-[#244B3B] dark:text-[#A9D1B4] hover:underline font-medium cursor-pointer"
              >
                Check & Sync Now
              </button>
            </div>
          );
        })()}
      </div>

      </>}
      {section==='Appearance'&&<>
      {/* Theme & Display */}
      <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#737B75] dark:text-[#9DA6A0]">
          Appearance & Environment
        </h2>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#202723] dark:text-[#F1F2EC]">
              Color Theme
            </div>
            <div className="text-[11px] text-[#737B75] dark:text-[#9DA6A0]">
              Currently in {theme === 'dark' ? 'Dark' : 'Light'} Mode
            </div>
          </div>

          <button
            onClick={toggleTheme}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E6E5DF] dark:border-[#354139] text-xs font-medium hover:bg-[#F6F5F1] dark:hover:bg-[#222A25] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Switch to Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#527563]" />
                <span>Switch to Dark</span>
              </>
            )}
          </button>
        </div>
      </div>

      </>}
      {section==='Data'&&<>
      {/* Danger Zone */}
      <div className="p-6 rounded-2xl border border-red-200 dark:border-red-950/80 bg-red-50/30 dark:bg-red-950/10 space-y-3">
        <h3 className="text-[10px] font-bold text-red-700 dark:text-red-400 uppercase tracking-widest">
          Sample workspace
        </h3>
        <p className="text-xs text-[#737B75] dark:text-[#9DA6A0]">
          Replace your records with sample data. Your login and profile stay the same. Export your backup first.
        </p>
        <button
          onClick={handleResetData}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-100/60 dark:hover:bg-red-900/30 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Replace records with samples</span>
        </button>
      </div>
    </>}
    </div>
  );
};
