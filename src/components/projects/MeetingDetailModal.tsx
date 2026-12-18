import React, { useState } from 'react';
import { ProjectMeeting, Project, MeetingStatus } from '../../types';
import { useNetwork } from '../../context/NetworkContext';
import {
  X,
  Calendar,
  Clock,
  Video,
  ExternalLink,
  Users,
  Copy,
  Check,
  Trash2,
  MapPin,
  FileText,
  Edit2,
  Save,
  AlertCircle,
  CheckCircle2,
  Ban,
} from 'lucide-react';

interface MeetingDetailModalProps {
  meeting: ProjectMeeting;
  project: Project;
  isOpen: boolean;
  onClose: () => void;
}

export const MeetingDetailModal: React.FC<MeetingDetailModalProps> = ({
  meeting,
  project,
  isOpen,
  onClose,
}) => {
  const {
    people,
    userProfile,
    deleteProjectMeeting,
    updateProjectMeeting,
    setSelectedPersonId,
    setActiveTab,
  } = useNetwork();

  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Editable fields
  const [editTitle, setEditTitle] = useState(meeting.title);
  const [editDate, setEditDate] = useState(meeting.date);
  const [editStartTime, setEditStartTime] = useState(meeting.startTime);
  const [editDuration, setEditDuration] = useState(meeting.durationMinutes || 60);
  const [editMeetingType, setEditMeetingType] = useState<'Online' | 'Offline'>(
    meeting.meetingType || (meeting.venueName ? 'Offline' : 'Online')
  );
  const [editMeetingUrl, setEditMeetingUrl] = useState(meeting.meetingUrl || '');
  const [editVenueName, setEditVenueName] = useState(meeting.venueName || '');
  const [editVenueAddress, setEditVenueAddress] = useState(meeting.venueAddress || '');
  const [editTimezone, setEditTimezone] = useState(meeting.timezone || 'Asia/Kolkata (IST)');
  const [editAgenda, setEditAgenda] = useState(meeting.agenda || '');
  const [editMeetingNotes, setEditMeetingNotes] = useState(meeting.meetingNotes || '');
  const [editOutcomes, setEditOutcomes] = useState(meeting.outcomes || '');
  const [editStatus, setEditStatus] = useState<MeetingStatus>(meeting.meetingStatus);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    if (meeting.meetingUrl) {
      navigator.clipboard.writeText(meeting.meetingUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyFullInvite = () => {
    const isOffline = meeting.meetingType === 'Offline' || Boolean(meeting.venueName);
    let text = `Meeting: ${meeting.title} (${project.name})\n`;
    text += `Date: ${meeting.date} at ${meeting.startTime} (${meeting.durationMinutes || 60} mins) [${meeting.timezone || 'Local'}]\n`;
    if (isOffline) {
      text += `Venue: ${meeting.venueName || 'In-Person'}\nAddress: ${meeting.venueAddress || ''}\n`;
    } else {
      text += `Platform: ${meeting.platform}\nLink: ${meeting.meetingUrl || 'TBD'}\n`;
    }
    if (meeting.agenda) text += `Agenda: ${meeting.agenda}\n`;
    if (meeting.outcomes) text += `Action Items / Outcomes: ${meeting.outcomes}\n`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenPerson = (personId: string) => {
    if (personId === 'me') return;
    onClose();
    setSelectedPersonId(personId);
    setActiveTab('people');
  };

  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = () => {
    deleteProjectMeeting(meeting.id);
    onClose();
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProjectMeeting(meeting.id, {
      title: editTitle.trim(),
      date: editDate,
      startTime: editStartTime,
      durationMinutes: Number(editDuration),
      meetingType: editMeetingType,
      meetingUrl: editMeetingType === 'Online' ? editMeetingUrl.trim() || undefined : undefined,
      venueName: editMeetingType === 'Offline' ? editVenueName.trim() || undefined : undefined,
      venueAddress: editMeetingType === 'Offline' ? editVenueAddress.trim() || undefined : undefined,
      timezone: editTimezone,
      agenda: editAgenda.trim() || undefined,
      meetingNotes: editMeetingNotes.trim() || undefined,
      outcomes: editOutcomes.trim() || undefined,
      meetingStatus: editStatus,
    });
    setIsEditing(false);
  };

  const handleQuickStatusChange = (newStatus: MeetingStatus) => {
    updateProjectMeeting(meeting.id, { meetingStatus: newStatus });
    setEditStatus(newStatus);
  };

  const isOffline = meeting.meetingType === 'Offline' || Boolean(meeting.venueName);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#E6E5DF] dark:border-[#2A352E] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-[#E6EEE7] dark:bg-[#222A25] text-[#244B3B] dark:text-[#A9D1B4] border border-[#244B3B]/20 shrink-0">
              {isOffline ? <MapPin className="w-4 h-4" /> : <Video className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#244B3B] dark:text-[#A9D1B4] truncate block">
                {project.name} Meeting
              </span>
              <h2 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC] truncate">
                {meeting.title}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {!isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-white rounded-lg transition-colors flex items-center gap-1 text-xs font-medium"
                title="Edit / Reschedule Meeting"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Edit / Reschedule</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {isEditing ? (
            /* Editing / Rescheduling Form */
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Meeting Title *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              {/* Status & Format */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Meeting Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as MeetingStatus)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Meeting Format</label>
                  <select
                    value={editMeetingType}
                    onChange={(e) => setEditMeetingType(e.target.value as 'Online' | 'Offline')}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  >
                    <option value="Online">Online Video Call</option>
                    <option value="Offline">In-Person (Offline)</option>
                  </select>
                </div>
              </div>

              {/* Reschedule Date, Time, Duration, Timezone */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Date *</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Duration (mins)</label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    value={editDuration}
                    onChange={(e) => setEditDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Timezone</label>
                  <input
                    type="text"
                    value={editTimezone}
                    onChange={(e) => setEditTimezone(e.target.value)}
                    placeholder="e.g. Asia/Kolkata (IST)"
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>
              </div>

              {editMeetingType === 'Online' ? (
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Meeting URL</label>
                  <input
                    type="url"
                    value={editMeetingUrl}
                    onChange={(e) => setEditMeetingUrl(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-neutral-500 mb-1 font-medium">Venue Name</label>
                    <input
                      type="text"
                      value={editVenueName}
                      onChange={(e) => setEditVenueName(e.target.value)}
                      placeholder="e.g. Constrag Studio"
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-500 mb-1 font-medium">Venue Physical Address</label>
                    <input
                      type="text"
                      value={editVenueAddress}
                      onChange={(e) => setEditVenueAddress(e.target.value)}
                      placeholder="Street, City, Pin/Postal code"
                      className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Agenda</label>
                <textarea
                  rows={2}
                  value={editAgenda}
                  onChange={(e) => setEditAgenda(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Meeting Notes</label>
                <textarea
                  rows={2}
                  value={editMeetingNotes}
                  onChange={(e) => setEditMeetingNotes(e.target.value)}
                  placeholder="Discussion points and internal context..."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">
                  Outcomes & Action Items (Project Level)
                </label>
                <textarea
                  rows={2}
                  value={editOutcomes}
                  onChange={(e) => setEditOutcomes(e.target.value)}
                  placeholder="Decisions made, next steps, action items..."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 text-neutral-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold rounded-lg flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Meeting Updates</span>
                </button>
              </div>
            </form>
          ) : (
            /* View Details Mode */
            <>
              {/* Metadata pill bar */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-mono flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                  <span>{meeting.date}</span>
                </span>
                <span className="px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-mono flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-neutral-400" />
                  <span>
                    {meeting.startTime}
                    {meeting.endTime ? ` – ${meeting.endTime}` : ''} ({meeting.durationMinutes || 60}m)
                  </span>
                </span>
                {meeting.timezone && (
                  <span className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 font-mono text-[10px]">
                    {meeting.timezone}
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    meeting.meetingStatus === 'Completed'
                      ? 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                      : meeting.meetingStatus === 'Cancelled'
                      ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {meeting.meetingStatus}
                </span>
              </div>

              {/* Online vs Offline Venue Section */}
              {isOffline ? (
                <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>In-Person Venue</span>
                    </span>
                    {meeting.venueAddress && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${meeting.venueName || ''} ${meeting.venueAddress}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-teal-600 dark:text-teal-400 font-medium hover:underline flex items-center gap-1"
                      >
                        <span>Open Map</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="font-semibold text-neutral-900 dark:text-white text-xs">
                    {meeting.venueName || 'Venue location'}
                  </div>
                  {meeting.venueAddress && (
                    <div className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {meeting.venueAddress}
                    </div>
                  )}
                </div>
              ) : (
                meeting.meetingUrl && (
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex items-center gap-2">
                      <Video className="w-4 h-4 text-teal-500 shrink-0" />
                      <a
                        href={/^https?:\/\//i.test(meeting.meetingUrl) ? meeting.meetingUrl : undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline truncate"
                      >
                        {meeting.meetingUrl}
                      </a>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-white rounded-lg transition-colors"
                        title="Copy Link"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <a
                        href={/^https?:\/\//i.test(meeting.meetingUrl) ? meeting.meetingUrl : undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium rounded-lg flex items-center gap-1 shadow-xs"
                      >
                        <span>Join</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )
              )}

              {/* Agenda */}
              {meeting.agenda && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Agenda & Discussion Topics
                  </div>
                  <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed bg-neutral-50 dark:bg-neutral-800/40 p-3 rounded-xl border border-neutral-200/60 dark:border-neutral-800">
                    {meeting.agenda}
                  </p>
                </div>
              )}

              {/* Meeting Notes */}
              {meeting.meetingNotes && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Meeting Context & Notes
                  </div>
                  <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed bg-neutral-50 dark:bg-neutral-800/40 p-3 rounded-xl border border-neutral-200/60 dark:border-neutral-800">
                    {meeting.meetingNotes}
                  </p>
                </div>
              )}

              {/* Outcomes & Action Items */}
              {meeting.outcomes ? (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Outcomes & Action Items</span>
                  </div>
                  <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/60 rounded-xl text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed">
                    {meeting.outcomes}
                  </div>
                </div>
              ) : (
                <div className="p-2.5 bg-neutral-50 dark:bg-neutral-800/30 rounded-xl border border-dashed border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-neutral-400">
                  <span>No recorded outcomes yet.</span>
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="text-teal-600 dark:text-teal-400 font-medium hover:underline text-[11px]"
                  >
                    + Record Outcomes
                  </button>
                </div>
              )}

              {/* Participants */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                  <span>Participants ({meeting.participantIds?.length || 0})</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Array.from(new Set(meeting.participantIds || [])).map((pid, idx) => {
                    const isSelf = pid === 'me';
                    const person = isSelf ? null : people.find((p) => p.id === pid);
                    const name = isSelf ? `You (${userProfile.fullName})` : person?.fullName || 'Member';
                    const role = isSelf
                      ? 'Operator'
                      : project.teamMembers?.find((tm) => tm.personId === pid)?.role || 'Member';

                    return (
                      <div
                        key={`${meeting.id}-${pid}-${idx}`}
                        onClick={() => !isSelf && handleOpenPerson(pid)}
                        className={`p-2 rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 flex items-center justify-between gap-2 ${
                          !isSelf ? 'cursor-pointer hover:border-neutral-400 transition-all' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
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
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                              {name}
                            </div>
                            <div className="text-[10px] text-neutral-500 truncate">{role}</div>
                          </div>
                        </div>
                        {!isSelf && <ExternalLink className="w-3 h-3 text-neutral-400 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        {!isEditing && (
          <div className="p-4 sm:p-5 bg-neutral-50 dark:bg-neutral-800/40 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDelete}
                className="p-1.5 text-neutral-400 hover:text-red-500 rounded-lg transition-colors"
                title="Delete Meeting"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              {meeting.meetingStatus !== 'Completed' && (
                <button
                  type="button"
                  onClick={() => handleQuickStatusChange('Completed')}
                  className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium px-2 py-1"
                >
                  ✓ Mark Completed
                </button>
              )}
              {meeting.meetingStatus !== 'Cancelled' && (
                <button
                  type="button"
                  onClick={() => handleQuickStatusChange('Cancelled')}
                  className="text-xs text-neutral-500 hover:text-red-500 font-medium px-2 py-1"
                >
                  Cancel Meeting
                </button>
              )}
              {meeting.meetingStatus !== 'Scheduled' && (
                <button
                  type="button"
                  onClick={() => handleQuickStatusChange('Scheduled')}
                  className="text-xs text-sky-600 dark:text-sky-400 hover:underline font-medium px-2 py-1"
                >
                  Re-open
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyFullInvite}
                className="px-3 py-1.5 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-medium rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy Invite</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
