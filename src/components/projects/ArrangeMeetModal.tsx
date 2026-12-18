import React, { useState } from 'react';
import { Project, ProjectMeeting, MeetingPlatform, Person } from '../../types';
import { useNetwork } from '../../context/NetworkContext';
import {
  X,
  Calendar,
  Clock,
  Video,
  Users,
  Link,
  MessageSquare,
  Send,
  Check,
  Copy,
  AlertCircle,
  ExternalLink,
  CheckCircle2,
  FileText,
} from 'lucide-react';

interface ArrangeMeetModalProps {
  project: Project;
  isOpen: boolean;
  onClose: () => void;
  initialDate?: string;
  initialTime?: string;
  initialTitle?: string;
}

const PLATFORMS: { id: MeetingPlatform; label: string; placeholder: string }[] = [
  { id: 'Google Meet', label: 'Google Meet', placeholder: 'https://meet.google.com/xxx-yyyy-zzz' },
  { id: 'Zoom', label: 'Zoom', placeholder: 'https://zoom.us/j/1234567890' },
  { id: 'Microsoft Teams', label: 'Microsoft Teams', placeholder: 'https://teams.microsoft.com/l/meetup-join/...' },
  { id: 'Other', label: 'Other Platform', placeholder: 'https://...' },
];

export const ArrangeMeetModal: React.FC<ArrangeMeetModalProps> = ({
  project,
  isOpen,
  onClose,
  initialDate,
  initialTime,
  initialTitle,
}) => {
  const {
    people,
    userProfile,
    addProjectMeeting,
    addInteraction,
    setSelectedPersonId,
    setActiveTab,
  } = useNetwork();

  // Get project team members
  const teamMemberIds = Array.from(new Set((project.teamMembers || []).map((m) => m.personId)));

  // Form State
  const [title, setTitle] = useState(
    initialTitle || `${project.name} Sync`
  );
  const [meetingType, setMeetingType] = useState<'Online' | 'Offline'>('Online');
  const [date, setDate] = useState(
    initialDate || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [startTime, setStartTime] = useState(initialTime || '18:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata (IST)'
  );
  const [platform, setPlatform] = useState<MeetingPlatform>('Google Meet');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [agenda, setAgenda] = useState('');
  const [meetingNotes, setMeetingNotes] = useState('');
  const [reminderPreset, setReminderPreset] = useState<string>('default');
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>(() => [
    ...teamMemberIds,
  ]);

  // Workflow states
  const [step, setStep] = useState<'details' | 'review'>('details');
  const [copied, setCopied] = useState(false);
  const [invitationsSent, setInvitationsSent] = useState(false);
  const [createdMeeting, setCreatedMeeting] = useState<ProjectMeeting | null>(null);

  if (!isOpen) return null;

  // Toggle participant selection
  const handleToggleParticipant = (personId: string) => {
    setSelectedParticipantIds((prev) =>
      prev.includes(personId) ? prev.filter((id) => id !== personId) : [...prev, personId]
    );
  };

  const handleSelectAll = () => {
    setSelectedParticipantIds([...teamMemberIds]);
  };

  const handleDeselectAll = () => {
    setSelectedParticipantIds([]);
  };

  const calculateEndTime = (start: string, duration: number) => {
    try {
      const [h, m] = start.split(':').map(Number);
      const totalMin = h * 60 + m + duration;
      const endH = Math.floor(totalMin / 60) % 24;
      const endM = totalMin % 60;
      return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
    } catch {
      return '';
    }
  };

  // Format meeting invitation text
  const formatInvitationMessage = (recipientName?: string) => {
    const greeting = recipientName ? `Hey ${recipientName.split(' ')[0]}, ` : '';
    const dateFormatted = new Date(date).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
    const calculatedEnd = calculateEndTime(startTime, durationMinutes);

    let msg = `${greeting}we've scheduled a ${project.name} meeting: "${title}"\n`;
    msg += `📅 Date: ${dateFormatted}\n`;
    msg += `⏰ Time: ${startTime} - ${calculatedEnd} (${timezone})\n`;
    if (meetingType === 'Online') {
      msg += `📍 Platform: ${platform}\n`;
      if (meetingUrl.trim()) {
        msg += `🔗 Meeting Link: ${meetingUrl.trim()}\n`;
      }
    } else {
      msg += `📍 Venue: ${venueName || 'In-Person'}\n`;
      if (venueAddress.trim()) {
        msg += `🏢 Address: ${venueAddress.trim()}\n`;
      }
    }
    if (agenda.trim()) {
      msg += `\nAgenda: ${agenda.trim()}`;
    }
    return msg;
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    setStep('review');
  };

  const handleSaveAndSend = () => {
    const calculatedEnd = calculateEndTime(startTime, durationMinutes);
    const reminderOverride =
      reminderPreset !== 'default'
        ? {
            preset: reminderPreset as any,
            enabled: reminderPreset !== 'none',
          }
        : undefined;

    // 1. Save Meeting Record in Storage
    const newMeeting = addProjectMeeting({
      projectId: project.id,
      title: title.trim(),
      date,
      startTime,
      endTime: calculatedEnd,
      durationMinutes,
      meetingType,
      platform: meetingType === 'Online' ? platform : 'Other',
      meetingUrl: meetingType === 'Online' ? meetingUrl.trim() || undefined : undefined,
      venueName: meetingType === 'Offline' ? venueName.trim() || undefined : undefined,
      venueAddress: meetingType === 'Offline' ? venueAddress.trim() || undefined : undefined,
      timezone,
      agenda: agenda.trim() || undefined,
      meetingNotes: meetingNotes.trim() || undefined,
      reminderSetting: reminderOverride,
      participantIds: selectedParticipantIds,
      createdBy: userProfile.fullName,
      deliveryStatus: 'Sent',
      meetingStatus: 'Scheduled',
    });

    setCreatedMeeting(newMeeting);

    // 2. Log in-app interaction for each participant
    selectedParticipantIds.forEach((pid) => {
      if (pid === 'me') return;
      const locationText =
        meetingType === 'Online'
          ? `${platform} (${meetingUrl || 'TBD'})`
          : `${venueName || 'Offline'} - ${venueAddress || ''}`;

      addInteraction({
        personId: pid,
        projectId: project.id,
        date,
        type: 'Meeting',
        summary: `Invited to ${project.name} meeting: "${title}".`,
        notes: `Type: ${meetingType}. Location: ${locationText}. Agenda: ${agenda}. Notes: ${meetingNotes}`,
      });
    });

    setInvitationsSent(true);
  };

  const handleCopyInvitation = () => {
    const text = formatInvitationMessage();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenWhatsAppGroup = () => {
    const text = formatInvitationMessage();
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleViewPerson = (personId: string) => {
    if (personId === 'me') return;
    onClose();
    setSelectedPersonId(personId);
    setActiveTab('people');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#E6E5DF] dark:border-[#2A352E] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#E6EEE7] dark:bg-[#222A25] text-[#244B3B] dark:text-[#A9D1B4] border border-[#244B3B]/20">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC]">
                Arrange Project Meet
              </h2>
              <p className="text-xs text-[#737B75] dark:text-[#9DA6A0]">
                Project: <span className="font-medium text-[#202723] dark:text-[#F1F2EC]">{project.name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {!invitationsSent ? (
          step === 'details' ? (
            <form onSubmit={handleProceedToReview} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Meeting Title */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Meeting Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekly Product Meeting, Architecture Sync"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>

              {/* Meeting Format Toggle: Online vs Offline */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Meeting Format *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMeetingType('Online')}
                    className={`py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-2 transition-all ${
                      meetingType === 'Online'
                        ? 'border-neutral-900 dark:border-white bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold shadow-xs'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:border-neutral-400'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Online Video Call</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMeetingType('Offline')}
                    className={`py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-2 transition-all ${
                      meetingType === 'Offline'
                        ? 'border-neutral-900 dark:border-white bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold shadow-xs'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:border-neutral-400'
                    }`}
                  >
                    <span>📍 In-Person Meeting</span>
                  </button>
                </div>
              </div>

              {/* Date, Time, Duration & Timezone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Start Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Duration
                  </label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                    <option value={90}>90 minutes</option>
                    <option value={120}>2 hours</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Timezone
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  >
                    <option value="Asia/Kolkata (IST)">Asia/Kolkata (IST)</option>
                    <option value="America/New_York (EST)">America/New_York (EST)</option>
                    <option value="America/Los_Angeles (PST)">America/Los_Angeles (PST)</option>
                    <option value="Europe/London (GMT)">Europe/London (GMT)</option>
                    <option value="Europe/Berlin (CET)">Europe/Berlin (CET)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>

              {/* Online Platform & URL vs Offline Venue & Address */}
              {meetingType === 'Online' ? (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Meeting Platform
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PLATFORMS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlatform(p.id)}
                        className={`p-2 rounded-lg text-xs font-medium text-center border transition-all ${
                          platform === p.id
                            ? 'border-neutral-900 dark:border-white bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold shadow-xs'
                            : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-neutral-500 mb-1">
                      <span>Meeting URL / Video Link</span>
                      <span className="text-[11px] text-neutral-400">
                        {meetingUrl.trim() ? 'Link configured' : 'Paste real meeting link'}
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="url"
                        value={meetingUrl}
                        onChange={(e) => setMeetingUrl(e.target.value)}
                        placeholder={PLATFORMS.find((p) => p.id === platform)?.placeholder || 'https://...'}
                        className="w-full px-3 py-2 pl-8 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      />
                      <Link className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200/80 dark:border-neutral-700">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      Venue Name *
                    </label>
                    <input
                      type="text"
                      required={meetingType === 'Offline'}
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      placeholder="e.g. Constrag Design Studio / Goodluck Cafe"
                      className="w-full px-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      Physical Address / Location *
                    </label>
                    <input
                      type="text"
                      required={meetingType === 'Offline'}
                      value={venueAddress}
                      onChange={(e) => setVenueAddress(e.target.value)}
                      placeholder="e.g. Plot 42, Senapati Bapat Road, Shivajinagar, Pune"
                      className="w-full px-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    />
                  </div>
                </div>
              )}

              {/* Reminder Override Setting */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Reminder Setting (Override Global Default)
                </label>
                <select
                  value={reminderPreset}
                  onChange={(e) => setReminderPreset(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                >
                  <option value="default">Use Global Default (from Settings)</option>
                  <option value="at_time">At scheduled time</option>
                  <option value="15m">15 minutes before</option>
                  <option value="30m">30 minutes before</option>
                  <option value="1h">1 hour before</option>
                  <option value="1d">1 day before</option>
                  <option value="2d">2 days before</option>
                  <option value="1w">1 week before</option>
                  <option value="none">No reminder for this meeting</option>
                </select>
              </div>

              {/* Team Participants Selection */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Select Participants ({selectedParticipantIds.length} of {teamMemberIds.length})</span>
                  </label>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="text-teal-600 dark:text-teal-400 hover:underline"
                    >
                      Select all
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={handleDeselectAll}
                      className="text-neutral-400 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 max-h-40 overflow-y-auto p-2 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 divide-y divide-neutral-100 dark:divide-neutral-800">
                  {teamMemberIds.map((pid, idx) => {
                    const isSelf = pid === 'me';
                    const person = isSelf
                      ? null
                      : people.find((p) => p.id === pid);

                    const name = isSelf ? `You (${userProfile.fullName})` : person?.fullName || 'Unknown';
                    const role = isSelf
                      ? 'Operator'
                      : project.teamMembers?.find((tm) => tm.personId === pid)?.role || 'Member';
                    const isSelected = selectedParticipantIds.includes(pid);

                    return (
                      <div
                        key={`${pid}-${idx}`}
                        className="flex items-center justify-between py-1.5 px-1 first:pt-0 last:pb-0"
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleParticipant(pid)}
                            className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 border-neutral-300 dark:border-neutral-600"
                          />
                          {!isSelf && person?.photo ? (
                            <img
                              src={person.photo}
                              alt={name}
                              className="w-6 h-6 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-bold flex items-center justify-center text-[10px] shrink-0">
                              {name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)}
                            </div>
                          )}
                          <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 truncate">
                            {name}
                          </span>
                          <span className="text-[10px] text-neutral-400">({role})</span>
                        </label>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleViewPerson(pid)}
                            className="text-[11px] text-neutral-400 hover:text-neutral-700 dark:hover:text-white p-1"
                            title="Open Profile"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Agenda / Description */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Agenda / Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={agenda}
                  onChange={(e) => setAgenda(e.target.value)}
                  placeholder="e.g. Discuss regulatory simulator progress, review UDCPR rules..."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>

              {/* Internal Meeting Notes */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Preparation & Meeting Notes (Internal)
                </label>
                <textarea
                  rows={2}
                  value={meetingNotes}
                  onChange={(e) => setMeetingNotes(e.target.value)}
                  placeholder="Internal notes, objectives, questions to bring up..."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>

              {/* Submit to review */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-1.5 text-xs text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={selectedParticipantIds.length === 0}
                  className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors shadow-xs disabled:opacity-50"
                >
                  Review Invitations ({selectedParticipantIds.length}) →
                </button>
              </div>
            </form>
          ) : (
            /* Review Step with Explicit Safety Confirmation */
            <div className="p-5 space-y-4">
              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    Prepared Meeting
                  </span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300">
                    {meetingType === 'Online' ? platform : 'In-Person (Offline)'}
                  </span>
                </div>
                <div className="text-sm font-bold text-neutral-900 dark:text-white">
                  {title}
                </div>
                <div className="text-xs text-neutral-600 dark:text-neutral-300 space-y-1">
                  <div>
                    📅 {date} · ⏰ {startTime} – {calculateEndTime(startTime, durationMinutes)} ({timezone})
                  </div>
                  {meetingType === 'Online' ? (
                    meetingUrl ? (
                      <div className="text-teal-600 dark:text-teal-400 truncate">🔗 {meetingUrl}</div>
                    ) : (
                      <div className="text-amber-600 dark:text-amber-400 text-[11px]">⚠️ No meeting URL entered (can be shared later)</div>
                    )
                  ) : (
                    <div className="text-neutral-700 dark:text-neutral-300 font-medium">
                      📍 {venueName || 'In-Person Venue'} {venueAddress ? `· ${venueAddress}` : ''}
                    </div>
                  )}
                  {agenda && <div className="text-neutral-500 italic mt-1">"{agenda}"</div>}
                  {meetingNotes && <div className="text-neutral-400 text-[11px]">Notes: {meetingNotes}</div>}
                  <div className="text-neutral-400 text-[11px] pt-1">
                    Reminder:{' '}
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">
                      {reminderPreset === 'default'
                        ? 'Global Default (from Settings)'
                        : reminderPreset === 'none'
                        ? 'Disabled'
                        : `${reminderPreset} before`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Participants summary */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Ready to send to {selectedParticipantIds.length} project member{selectedParticipantIds.length > 1 ? 's' : ''}:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set(selectedParticipantIds)).map((pid, idx) => {
                    const isSelf = pid === 'me';
                    const person = isSelf ? null : people.find((p) => p.id === pid);
                    const name = isSelf ? 'You' : person?.fullName || 'Contact';
                    const hasPhone = Boolean(person?.phone || person?.whatsapp);
                    return (
                      <span
                        key={`${pid}-${idx}`}
                        className="text-xs px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200/80 dark:border-neutral-700 flex items-center gap-1"
                      >
                        <span>{name}</span>
                        {hasPhone && <span className="text-[10px] text-emerald-500">📱</span>}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Safety notice */}
              <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 rounded-xl text-xs text-neutral-700 dark:text-neutral-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block text-amber-900 dark:text-amber-300">
                    Explicit Confirmation Required
                  </span>
                  Creating this meet will save a persistent record to {project.name}, link interactions to participant timelines, and allow instant sharing via WhatsApp, SMS, or copy link.
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                >
                  ← Back to Details
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-1.5 text-xs text-neutral-500 hover:text-neutral-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAndSend}
                    className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors shadow-xs flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm & Schedule Meeting</span>
                  </button>
                </div>
              </div>
            </div>
          )
        ) : (
          /* Confirmation & Sharing Screen */
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                Meeting Successfully Scheduled
              </h3>
              <p className="text-xs text-neutral-500 mt-1">
                Saved to {project.name}. Timeline records created for all {selectedParticipantIds.length} members.
              </p>
            </div>

            {/* Quick Share buttons */}
            <div className="p-4 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
              <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Share Invitation with Project Members:
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyInvitation}
                  className="px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied Invitation!' : 'Copy Full Invite'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenWhatsAppGroup}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Share via WhatsApp</span>
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors shadow-xs"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
