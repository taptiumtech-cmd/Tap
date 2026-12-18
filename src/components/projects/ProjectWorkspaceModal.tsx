import React, { useState, useEffect } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import {
  Project,
  ProjectRole,
  ProjectMeeting,
  ProjectTask,
  ProjectMilestone,
  TaskPriority,
  TaskStatus,
  ReminderPreset,
} from '../../types';
import { ArrangeMeetModal } from './ArrangeMeetModal';
import { MeetingDetailModal } from './MeetingDetailModal';
import { ResourceTaskTimeline } from './ResourceTaskTimeline';
import {
  X,
  Edit2,
  Save,
  Clock,
  Calendar,
  CheckCircle,
  Video,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Crown,
  Users,
  Flag,
  Send,
  MessageSquare,
  Filter,
  Check,
  List,
  GanttChartSquare,
} from 'lucide-react';

interface ProjectWorkspaceModalProps {
  projectId: string;
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'overview' | 'tasks' | 'milestones' | 'timeline' | 'meetings' | 'team';
}

export const ProjectWorkspaceModal: React.FC<ProjectWorkspaceModalProps> = ({
  projectId,
  isOpen,
  onClose,
  initialTab = 'overview',
}) => {
  const {
    projects,
    people,
    userProfile,
    projectMeetings,
    setSelectedProjectId,
    setSelectedPersonId,
    setActiveTab,
    updateProject,
    addTaskToProject,
    updateProjectTask,
    deleteProjectTask,
    addMilestoneToProject,
    updateProjectMilestone,
    deleteProjectMilestone,
    addProjectUpdate,
    addPersonToProject,
    removePersonFromProject,
  } = useNetwork();

  const [activeTab, setActiveWorkspaceTab] = useState<
    'overview' | 'tasks' | 'milestones' | 'timeline' | 'meetings' | 'team'
  >(initialTab);

  const [timelineViewMode, setTimelineViewMode] = useState<'chronological' | 'planner'>(() => {
    try {
      const saved = sessionStorage.getItem('kith_timeline_view_mode');
      if (saved === 'chronological' || saved === 'planner') return saved;
    } catch {
      // ignore storage errors
    }
    return 'chronological';
  });

  const handleTimelineViewChange = (mode: 'chronological' | 'planner') => {
    setTimelineViewMode(mode);
    try {
      sessionStorage.setItem('kith_timeline_view_mode', mode);
    } catch {
      // ignore storage errors
    }
  };

  const [taskFormError, setTaskFormError] = useState<string | null>(null);

  const liveProject = projects.find((p) => p.id === projectId);

  // Inline project details editing state
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [editName, setEditName] = useState('');
  const [editIndustry, setEditIndustry] = useState('');
  const [editStatus, setEditStatus] = useState<any>('Active');
  const [editStartDate, setEditStartDate] = useState('');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [editObjective, setEditObjective] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editSkills, setEditSkills] = useState('');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Task modal & filter state
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('me');
  const [taskStartDate, setTaskStartDate] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Medium');
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('Not Started');
  const [taskReminderPreset, setTaskReminderPreset] = useState<ReminderPreset>('1d');
  const [taskSubtasks, setTaskSubtasks] = useState<
    { id: string; title: string; completed: boolean; dueDate?: string }[]
  >([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newSubtaskDueDate, setNewSubtaskDueDate] = useState('');
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});
  const [taskStatusFilter, setTaskStatusFilter] = useState('All');

  // Milestone modal state
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<ProjectMilestone | null>(null);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDueDate, setMilestoneDueDate] = useState('');
  const [milestoneDesc, setMilestoneDesc] = useState('');
  const [milestoneReminderPreset, setMilestoneReminderPreset] = useState<ReminderPreset>('1d');

  // Meeting Modals
  const [isArrangeMeetingOpen, setIsArrangeMeetingOpen] = useState(false);
  const [selectedMeetingForDetail, setSelectedMeetingForDetail] = useState<ProjectMeeting | null>(
    null
  );

  // New update state
  const [newUpdateContent, setNewUpdateContent] = useState('');

  // Add team member modal state
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [newMemberPersonId, setNewMemberPersonId] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<ProjectRole>('Collaborator');
  const [newMemberResponsibilities, setNewMemberResponsibilities] = useState('');

  // Initialize edit fields when project changes or when edit mode is toggled
  useEffect(() => {
    if (liveProject) {
      setEditName(liveProject.name || '');
      setEditIndustry(liveProject.industry || 'Technology');
      setEditStatus(liveProject.status || 'Active');
      setEditStartDate(liveProject.startDate || '');
      setEditTargetDate(liveProject.targetDate || '');
      setEditObjective(liveProject.objective || '');
      setEditDescription(liveProject.description || '');
      setEditSkills((liveProject.requiredSkills || []).join(', '));
    }
  }, [liveProject, isEditingDetails]);

  if (!isOpen || !liveProject) return null;

  const getPersonName = (pid?: string) => {
    if (!pid || pid === 'me') return 'You';
    const person = people.find((p) => p.id === pid);
    return person ? person.fullName : pid;
  };

  const getStatusColor = (status: string) => {
    if (status === 'Active')
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
    if (status === 'Planning')
      return 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400 border-blue-200 dark:border-blue-800';
    if (status === 'Idea' || status === 'Research')
      return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 border-amber-200 dark:border-amber-800';
    if (status === 'Completed')
      return 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-400 border-teal-200 dark:border-teal-800';
    return 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400 border-neutral-200';
  };

  const getPriorityBadge = (p: TaskPriority) => {
    if (p === 'Urgent')
      return 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 font-bold';
    if (p === 'High')
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 font-semibold';
    if (p === 'Medium')
      return 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30';
    return 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-400 border-neutral-500/30';
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;

    const skills = editSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    updateProject(liveProject.id, {
      name: editName.trim(),
      industry: editIndustry.trim(),
      status: editStatus,
      startDate: editStartDate.trim() || undefined,
      targetDate: editTargetDate.trim() || undefined,
      objective: editObjective.trim(),
      description: editDescription.trim(),
      requiredSkills: skills,
    });

    setIsEditingDetails(false);
    setSaveFeedback('Project changes saved successfully!');
    setTimeout(() => setSaveFeedback(null), 3000);
  };

  const handleOpenEditTask = (task: ProjectTask) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDescription(task.description || '');
    setTaskAssignee(task.assignedPersonId || '');
    setTaskStartDate(task.startDate || '');
    setTaskDueDate(task.dueDate || '');
    setTaskPriority(task.priority);
    setTaskStatus(task.status);
    setTaskReminderPreset(task.reminderSetting?.preset || '1d');
    setTaskSubtasks(task.subtasks || []);
    setTaskFormError(null);
    setIsTaskModalOpen(true);
  };

  const handleOpenAddTask = () => {
    setEditingTask(null);
    setTaskTitle('');
    setTaskDescription('');
    setTaskAssignee('me');
    setTaskStartDate('');
    setTaskDueDate('');
    setTaskPriority('Medium');
    setTaskStatus('Not Started');
    setTaskReminderPreset('1d');
    setTaskSubtasks([]);
    setTaskFormError(null);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditMilestone = (m: ProjectMilestone) => {
    setEditingMilestone(m);
    setMilestoneTitle(m.title);
    setMilestoneDueDate(m.dueDate);
    setMilestoneDesc(m.description || '');
    setMilestoneReminderPreset(m.reminderSetting?.preset || '1d');
    setIsMilestoneModalOpen(true);
  };

  const handleOpenAddMilestone = () => {
    setEditingMilestone(null);
    setMilestoneTitle('');
    setMilestoneDueDate('');
    setMilestoneDesc('');
    setMilestoneReminderPreset('1d');
    setIsMilestoneModalOpen(true);
  };

  const handleAddTeamMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberPersonId) return;

    addPersonToProject(liveProject.id, {
      personId: newMemberPersonId,
      role: newMemberRole,
      responsibilities: newMemberResponsibilities.trim() || undefined,
      dateAdded: new Date().toISOString().split('T')[0],
      status: 'Active',
    });

    setIsAddMemberOpen(false);
    setNewMemberPersonId('');
    setNewMemberRole('Collaborator');
    setNewMemberResponsibilities('');
    setSaveFeedback('Team member added to project!');
    setTimeout(() => setSaveFeedback(null), 2500);
  };

  const currentMeetings = projectMeetings.filter((m) => m.projectId === liveProject.id);
  const nextMeeting = currentMeetings
    .filter((m) => m.meetingStatus === 'Scheduled' && m.date >= new Date().toISOString().split('T')[0])
    .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`))[0];

  const pendingMilestones = (liveProject.milestones || []).filter((m) => m.status !== 'Completed');
  const nextMilestone = [...pendingMilestones].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  const tasks = liveProject.tasks || [];
  const completedTasksCount = tasks.filter((t) => t.status === 'Completed').length;
  const progressPercent = tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

  const filteredTasks = tasks.filter((t) => {
    if (taskStatusFilter !== 'All' && t.status !== taskStatusFilter) return false;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#1D231F] border border-[#E6E5DF] dark:border-[#2A352E] rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#E6E5DF] dark:border-[#2A352E] bg-[#F6F5F1] dark:bg-[#151916] flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-serif text-2xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC] truncate">
                {liveProject.name}
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${getStatusColor(
                  liveProject.status
                )}`}
              >
                {liveProject.status}
              </span>
              <span className="flex items-center gap-1 text-[11px] text-[#737B75] dark:text-[#9DA6A0] font-medium px-2 py-0.5 rounded-md bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139]">
                <Crown className="w-3 h-3 text-amber-500" />
                <span>Owner: {getPersonName(liveProject.ownerPersonId || 'me')}</span>
              </span>
            </div>
            <div className="text-xs text-[#737B75] dark:text-[#9DA6A0] truncate">
              {liveProject.industry} · Start: {liveProject.startDate || 'N/A'} · Target:{' '}
              {liveProject.targetDate || 'N/A'}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditingDetails(!isEditingDetails)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                isEditingDetails
                  ? 'bg-[#244B3B] text-white border-transparent'
                  : 'border-[#E6E5DF] dark:border-[#354139] hover:bg-[#F6F5F1] dark:hover:bg-[#222A25] text-[#202723] dark:text-[#F1F2EC]'
              }`}
              title="Edit project name, dates, status, and details"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEditingDetails ? 'Close Form' : 'Edit Details'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedProjectId(liveProject.id);
                setActiveTab('projects');
                onClose();
              }}
              className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-semibold flex items-center gap-1 transition-colors"
              title="Switch to full Projects Tab"
            >
              <span className="hidden sm:inline">Projects Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-white rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Save confirmation toast */}
        {saveFeedback && (
          <div className="px-5 py-2 bg-emerald-50 dark:bg-emerald-950/70 border-b border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-500" />
            <span>{saveFeedback}</span>
          </div>
        )}

        {/* Collapsible Edit Details Panel */}
        {isEditingDetails && (
          <form
            onSubmit={handleSaveDetails}
            className="p-4 sm:p-5 border-b border-neutral-200 dark:border-neutral-800 bg-teal-50/20 dark:bg-teal-950/10 space-y-3.5 text-xs animate-in slide-in-from-top-2 duration-150"
          >
            <div className="flex items-center justify-between pb-1 border-b border-neutral-200 dark:border-neutral-800">
              <span className="font-bold text-neutral-900 dark:text-white text-xs uppercase tracking-wider">
                Edit Core Project Information
              </span>
              <span className="text-[11px] text-neutral-500">
                Shared live with Network Graph & Projects Tab
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Project Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Industry</label>
                <input
                  type="text"
                  value={editIndustry}
                  onChange={(e) => setEditIndustry(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Project Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs font-semibold"
                >
                  <option value="Idea">Idea</option>
                  <option value="Research">Research</option>
                  <option value="Planning">Planning</option>
                  <option value="Active">Active</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Start Date</label>
                <input
                  type="date"
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Target Completion Date</label>
                <input
                  type="date"
                  value={editTargetDate}
                  onChange={(e) => setEditTargetDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Primary Objective</label>
                <input
                  type="text"
                  value={editObjective}
                  onChange={(e) => setEditObjective(e.target.value)}
                  placeholder="e.g. Reduce structural carbon waste by 25%"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">
                  Required Skills (comma separated)
                </label>
                <input
                  type="text"
                  value={editSkills}
                  onChange={(e) => setEditSkills(e.target.value)}
                  placeholder="e.g. Python, AI, Structural Engineering"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-neutral-500 mb-1 font-medium">Description</label>
              <textarea
                rows={2}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="What is this project building?"
                className="w-full px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditingDetails(false)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Project Updates</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-4 sm:px-5 border-b border-[#E6E5DF] dark:border-[#2A352E] bg-[#F6F5F1] dark:bg-[#151916] overflow-x-auto text-xs shrink-0">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'tasks', label: `Tasks (${tasks.length})` },
              { id: 'milestones', label: `Milestones (${liveProject.milestones?.length || 0})` },
              { id: 'meetings', label: `Meetings (${currentMeetings.length})` },
              { id: 'timeline', label: 'Timeline' },
              { id: 'team', label: `Team (${liveProject.teamMembers?.length || 0})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveWorkspaceTab(tab.id)}
              className={`py-3 px-3.5 font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#244B3B] text-[#244B3B] dark:border-[#A9D1B4] dark:text-[#A9D1B4]'
                  : 'border-transparent text-[#737B75] hover:text-[#202723] dark:hover:text-[#F1F2EC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Workspace Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Objective & Description */}
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Primary Objective & Scope
                </div>
                <div className="text-sm font-semibold text-neutral-900 dark:text-white">
                  {liveProject.objective || 'No primary objective specified.'}
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {liveProject.description || 'No detailed description available.'}
                </p>
              </div>

              {/* Snapshot Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                {/* Progress Card */}
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 space-y-2">
                  <div className="flex items-center justify-between text-neutral-500">
                    <span className="font-semibold uppercase tracking-wider text-[10px]">
                      Task Completion
                    </span>
                    <span className="font-mono text-neutral-900 dark:text-white font-bold">
                      {progressPercent}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-neutral-500 flex justify-between">
                    <span>{completedTasksCount} done</span>
                    <span>{tasks.length - completedTasksCount} pending</span>
                  </div>
                </div>

                {/* Upcoming Milestone */}
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 space-y-1.5">
                  <span className="font-semibold uppercase tracking-wider text-[10px] text-amber-500 block">
                    Next Milestone
                  </span>
                  {nextMilestone ? (
                    <>
                      <div className="font-bold text-neutral-900 dark:text-white truncate">
                        {nextMilestone.title}
                      </div>
                      <div className="text-[11px] text-neutral-500 flex items-center gap-1 font-mono">
                        <Calendar className="w-3 h-3 text-amber-500" />
                        <span>Due: {nextMilestone.dueDate}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] text-neutral-400 italic">No upcoming milestones</div>
                  )}
                </div>

                {/* Next Meeting */}
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 space-y-1.5">
                  <span className="font-semibold uppercase tracking-wider text-[10px] text-teal-500 block">
                    Next Meeting
                  </span>
                  {nextMeeting ? (
                    <>
                      <div className="font-bold text-neutral-900 dark:text-white truncate">
                        {nextMeeting.title}
                      </div>
                      <div className="text-[11px] text-neutral-500 flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3 text-teal-500" />
                        <span>
                          {nextMeeting.date} at {nextMeeting.startTime}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] text-neutral-400 italic">No meetings scheduled</div>
                  )}
                </div>
              </div>

              {/* Project Updates Feed */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    Important Updates & Log
                  </h3>
                </div>

                {/* Post update bar */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newUpdateContent}
                    onChange={(e) => setNewUpdateContent(e.target.value)}
                    placeholder="Log a key progress update or decision..."
                    className="flex-1 px-3 py-2 bg-neutral-50 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newUpdateContent.trim()) {
                        addProjectUpdate(liveProject.id, newUpdateContent);
                        setNewUpdateContent('');
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newUpdateContent.trim()) {
                        addProjectUpdate(liveProject.id, newUpdateContent);
                        setNewUpdateContent('');
                      }
                    }}
                    disabled={!newUpdateContent.trim()}
                    className="px-3.5 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-xl text-xs font-semibold hover:bg-neutral-800 disabled:opacity-40 transition-colors flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Post</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {(liveProject.updates || []).length > 0 ? (
                    (liveProject.updates || []).slice(0, 5).map((u) => (
                      <div
                        key={u.id}
                        className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/30 border border-neutral-200/80 dark:border-neutral-700/60 text-xs flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-neutral-800 dark:text-neutral-200 leading-relaxed">
                            {u.content}
                          </p>
                          <div className="text-[10px] text-neutral-400 font-mono">
                            {u.authorName} · {u.date}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-neutral-400 italic py-2">
                      No project updates recorded yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: TASKS */}
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold text-neutral-500">Filter:</span>
                  {['All', 'Not Started', 'In Progress', 'Blocked', 'Completed'].map((s) => (
                    <button
                      key={s}
                      onClick={() => setTaskStatusFilter(s)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                        taskStatusFilter === s
                          ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleOpenAddTask}
                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Task</span>
                </button>
              </div>

              {filteredTasks.length > 0 ? (
                <div className="space-y-2.5">
                  {filteredTasks.map((t) => {
                    const isExpanded = !!expandedTaskIds[t.id];
                    const subtasks = t.subtasks || [];
                    const completedSubtasks = subtasks.filter((st) => st.completed).length;

                    return (
                      <div
                        key={t.id}
                        className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                const newStatus: TaskStatus =
                                  t.status === 'Completed' ? 'In Progress' : 'Completed';
                                updateProjectTask(liveProject.id, t.id, { status: newStatus });
                              }}
                              className="mt-0.5 text-neutral-400 hover:text-emerald-500 transition-colors"
                            >
                              {t.status === 'Completed' ? (
                                <CheckSquare className="w-4 h-4 text-emerald-500" />
                              ) : (
                                <Square className="w-4 h-4" />
                              )}
                            </button>

                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`font-semibold text-neutral-900 dark:text-white ${
                                    t.status === 'Completed' ? 'line-through text-neutral-400' : ''
                                  }`}
                                >
                                  {t.title}
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[10px] border ${getPriorityBadge(
                                    t.priority
                                  )}`}
                                >
                                  {t.priority}
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[10px] font-medium ${
                                    t.status === 'Completed'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                      : t.status === 'In Progress'
                                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                      : t.status === 'Blocked'
                                      ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                      : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-400'
                                  }`}
                                >
                                  {t.status}
                                </span>
                              </div>

                              {t.description && (
                                <p className="text-neutral-500 text-[11px] line-clamp-2">
                                  {t.description}
                                </p>
                              )}

                              <div className="flex items-center gap-3 text-[10px] text-neutral-400 font-mono flex-wrap">
                                <span>
                                  Assignee:{' '}
                                  {t.assignedPersonId
                                    ? getPersonName(t.assignedPersonId)
                                    : 'Unassigned'}
                                </span>
                                {t.dueDate && (
                                  <span className="flex items-center gap-1 text-teal-600 dark:text-teal-400">
                                    <Clock className="w-3 h-3" />
                                    <span>Due: {t.dueDate}</span>
                                  </span>
                                )}
                                {subtasks.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedTaskIds((prev) => ({ ...prev, [t.id]: !isExpanded }))
                                    }
                                    className="text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 underline flex items-center gap-0.5"
                                  >
                                    <span>
                                      Subtasks: {completedSubtasks}/{subtasks.length}
                                    </span>
                                    {isExpanded ? (
                                      <ChevronDown className="w-3 h-3" />
                                    ) : (
                                      <ChevronRight className="w-3 h-3" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenEditTask(t)}
                              className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                              title="Edit task"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete task "${t.title}"?`)) {
                                  deleteProjectTask(liveProject.id, t.id);
                                }
                              }}
                              className="p-1 text-neutral-400 hover:text-red-500"
                              title="Delete task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Subtasks dropdown list */}
                        {isExpanded && subtasks.length > 0 && (
                          <div className="pl-6 pt-1 space-y-1.5 border-t border-neutral-200/60 dark:border-neutral-700/60">
                            {subtasks.map((st) => (
                              <div
                                key={st.id}
                                className="flex items-center justify-between text-[11px] p-1 rounded bg-neutral-100 dark:bg-neutral-800/60"
                              >
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updatedSubtasks = subtasks.map((s) =>
                                        s.id === st.id ? { ...s, completed: !s.completed } : s
                                      );
                                      updateProjectTask(liveProject.id, t.id, {
                                        subtasks: updatedSubtasks,
                                      });
                                    }}
                                  >
                                    {st.completed ? (
                                      <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
                                    ) : (
                                      <Square className="w-3.5 h-3.5 text-neutral-400" />
                                    )}
                                  </button>
                                  <span
                                    className={
                                      st.completed ? 'line-through text-neutral-400' : 'text-neutral-800 dark:text-neutral-200'
                                    }
                                  >
                                    {st.title}
                                  </span>
                                </div>
                                {st.dueDate && (
                                  <span className="text-[10px] text-neutral-400 font-mono">
                                    {st.dueDate}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-neutral-400 text-xs">
                  No tasks matching the selected filter. Click "+ Add Task" to create one.
                </div>
              )}
            </div>
          )}

          {/* TAB: MILESTONES */}
          {activeTab === 'milestones' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-neutral-500">
                  Track primary project milestones, target delivery dates, and reminder schedules.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddMilestone}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Milestone</span>
                </button>
              </div>

              {(liveProject.milestones || []).length > 0 ? (
                <div className="space-y-2.5">
                  {(liveProject.milestones || []).map((m) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 flex items-center justify-between text-xs gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            const newStatus = m.status === 'Completed' ? 'Pending' : 'Completed';
                            updateProjectMilestone(liveProject.id, m.id, { status: newStatus });
                          }}
                        >
                          {m.status === 'Completed' ? (
                            <CheckCircle className="w-5 h-5 text-emerald-500" />
                          ) : (
                            <div className="w-5 h-5 rounded-full border-2 border-neutral-400 flex items-center justify-center text-[10px]">
                              •
                            </div>
                          )}
                        </button>
                        <div className="space-y-0.5">
                          <div
                            className={`font-bold text-neutral-900 dark:text-white ${
                              m.status === 'Completed' ? 'line-through text-neutral-400' : ''
                            }`}
                          >
                            {m.title}
                          </div>
                          {m.description && (
                            <p className="text-[11px] text-neutral-500">{m.description}</p>
                          )}
                          <div className="text-[10px] text-amber-600 dark:text-amber-400 font-mono flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>Target Date: {m.dueDate}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditMilestone(m)}
                          className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                          title="Edit milestone"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete milestone "${m.title}"?`)) {
                              deleteProjectMilestone(liveProject.id, m.id);
                            }
                          }}
                          className="p-1 text-neutral-400 hover:text-red-500"
                          title="Delete milestone"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-neutral-400 text-xs">
                  No milestones added yet. Click "+ Add Milestone" to outline project phases.
                </div>
              )}
            </div>
          )}

          {/* TAB: MEETINGS */}
          {activeTab === 'meetings' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-neutral-500">
                  Scheduled team syncs, platform links, agendas, and offline meeting venues.
                </p>
                <button
                  type="button"
                  onClick={() => setIsArrangeMeetingOpen(true)}
                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Schedule Meeting</span>
                </button>
              </div>

              {currentMeetings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentMeetings.map((meet) => (
                    <div
                      key={meet.id}
                      onClick={() => setSelectedMeetingForDetail(meet)}
                      className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 cursor-pointer hover:border-teal-500/50 transition-all text-xs space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-neutral-900 dark:text-white">
                          {meet.title}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                            meet.meetingStatus === 'Completed'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : meet.meetingStatus === 'Cancelled'
                              ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                              : 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                          }`}
                        >
                          {meet.meetingStatus}
                        </span>
                      </div>

                      <div className="text-[11px] text-neutral-500 font-mono space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-teal-500" />
                          <span>
                            {meet.date} at {meet.startTime} ({meet.durationMinutes || 60}m)
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <Video className="w-3.5 h-3.5 text-neutral-400" />
                          <span>
                            {meet.meetingType === 'Offline'
                              ? `Venue: ${meet.venueName || meet.venueAddress || 'In Person'}`
                              : `Platform: ${meet.platform}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-neutral-400" />
                          <span>{meet.participantIds?.length || 0} participant(s)</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-neutral-400 text-xs">
                  No meetings scheduled for this project.
                </div>
              )}
            </div>
          )}

          {/* TAB: TIMELINE */}
          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <p className="text-xs text-neutral-500">
                  {timelineViewMode === 'chronological'
                    ? 'Lightweight chronological timeline of all project kickoff events, tasks, milestones, and meetings.'
                    : 'Resource-based task planning timeline aligned by team member.'}
                </p>

                <div
                  role="tablist"
                  aria-label="Timeline visualization mode"
                  className="inline-flex items-center p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 self-start sm:self-auto shrink-0"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={timelineViewMode === 'chronological'}
                    onClick={() => handleTimelineViewChange('chronological')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      timelineViewMode === 'chronological'
                        ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-2xs font-semibold'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>Chronological</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={timelineViewMode === 'planner'}
                    onClick={() => handleTimelineViewChange('planner')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      timelineViewMode === 'planner'
                        ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-2xs font-semibold'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                    }`}
                  >
                    <GanttChartSquare className="w-3.5 h-3.5" />
                    <span>Task Planning</span>
                  </button>
                </div>
              </div>

              {timelineViewMode === 'chronological' ? (
                <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-200 dark:before:bg-neutral-800">
                  {[
                    ...(liveProject.startDate
                      ? [{ date: liveProject.startDate, title: 'Project Kickoff', type: 'start', status: undefined as string | undefined }]
                      : []),
                    ...(liveProject.milestones || []).map((m) => ({
                      date: m.dueDate,
                      title: `Milestone: ${m.title}`,
                      type: 'milestone',
                      status: m.status as string | undefined,
                    })),
                    ...(liveProject.tasks || [])
                      .filter((t) => t.dueDate)
                      .map((t) => ({
                        date: t.dueDate!,
                        title: `Task Deadline: ${t.title}`,
                        type: 'task',
                        status: t.status as string | undefined,
                      })),
                    ...currentMeetings.map((m) => ({
                      date: m.date,
                      title: `Meeting: ${m.title} (${m.startTime})`,
                      type: 'meeting',
                      status: m.meetingStatus as string | undefined,
                    })),
                    ...(liveProject.targetDate
                      ? [{ date: liveProject.targetDate, title: 'Target Completion Date', type: 'target', status: undefined as string | undefined }]
                      : []),
                  ]
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((evt, idx) => (
                      <div key={idx} className="relative group">
                        <div className="absolute -left-6 top-1.5 w-5 h-5 rounded-full border-2 bg-white dark:bg-neutral-900 border-neutral-400 dark:border-neutral-600 flex items-center justify-center text-[10px]">
                          •
                        </div>
                        <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-teal-600 dark:text-teal-400 font-semibold text-[11px]">
                              {evt.date}
                            </span>
                            <span className="font-semibold text-neutral-900 dark:text-white">
                              {evt.title}
                            </span>
                          </div>
                          {evt.status && (
                            <span
                              className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${getStatusColor(
                                evt.status
                              )}`}
                            >
                              {evt.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <ResourceTaskTimeline
                  project={liveProject}
                  people={people}
                  userProfile={userProfile}
                  onEditTask={handleOpenEditTask}
                  onAddTask={handleOpenAddTask}
                  onUpdateTask={updateProjectTask}
                  compact
                />
              )}
            </div>
          )}

          {/* TAB: TEAM */}
          {activeTab === 'team' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-neutral-500">
                  Team members collaborate on project tasks and receive meeting invitations.
                </p>
                <button
                  type="button"
                  onClick={() => setIsAddMemberOpen(true)}
                  className="px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Team Member</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {(liveProject.teamMembers || []).map((m, idx) => {
                  const person = people.find((p) => p.id === m.personId);
                  const isOwner = liveProject.ownerPersonId === m.personId || (m.personId === 'me' && !liveProject.ownerPersonId);

                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-neutral-900 dark:text-white truncate">
                            {getPersonName(m.personId)}
                          </span>
                          {isOwner && <Crown className="w-3.5 h-3.5 text-amber-500" />}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {m.role} {m.responsibilities ? `· ${m.responsibilities}` : ''}
                        </div>
                        {person?.company && (
                          <div className="text-[10px] text-neutral-400">{person.company}</div>
                        )}
                      </div>

                      {m.personId !== 'me' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Remove ${getPersonName(m.personId)} from project?`)) {
                              removePersonFromProject(liveProject.id, m.personId);
                            }
                          }}
                          className="p-1 text-neutral-400 hover:text-red-500"
                          title="Remove from team"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Task Modal (Create / Edit) */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm animate-in fade-in duration-100">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!taskTitle.trim()) return;
              if (taskStartDate && taskDueDate && taskStartDate > taskDueDate) {
                setTaskFormError('Start date cannot be after due date.');
                return;
              }
              setTaskFormError(null);

              if (editingTask) {
                const ok = updateProjectTask(liveProject.id, editingTask.id, {
                  title: taskTitle.trim(),
                  description: taskDescription.trim() || undefined,
                  assignedPersonId: taskAssignee || undefined,
                  startDate: taskStartDate || undefined,
                  dueDate: taskDueDate || undefined,
                  priority: taskPriority,
                  status: taskStatus,
                  subtasks: taskSubtasks,
                  reminderSetting: {
                    preset: taskReminderPreset,
                    enabled: taskReminderPreset !== 'none',
                  },
                });
                if (!ok) {
                  setTaskFormError('Failed to save task changes. Please verify dates and try again.');
                  return;
                }
              } else {
                addTaskToProject(liveProject.id, {
                  projectId: liveProject.id,
                  title: taskTitle.trim(),
                  description: taskDescription.trim() || undefined,
                  assignedPersonId: taskAssignee || undefined,
                  startDate: taskStartDate || undefined,
                  dueDate: taskDueDate || undefined,
                  priority: taskPriority,
                  status: taskStatus,
                  subtasks: taskSubtasks,
                  reminderSetting: {
                    preset: taskReminderPreset,
                    enabled: taskReminderPreset !== 'none',
                  },
                });
              }
              setIsTaskModalOpen(false);
            }}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                {editingTask ? 'Edit Task' : 'Create Project Task'}
              </h3>
              <button
                type="button"
                onClick={() => setIsTaskModalOpen(false)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {taskFormError && (
              <div className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
                {taskFormError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Task Title *</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Validate structural drawings with municipal reviewer"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Description</label>
                <textarea
                  rows={2}
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Specific details, links, or expectations..."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Assignee</label>
                  <select
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  >
                    <option value="">Unassigned</option>
                    <option value="me">You ({userProfile.fullName})</option>
                    {(liveProject.teamMembers || [])
                      .filter((m) => m.personId !== 'me')
                      .map((m) => (
                        <option key={m.personId} value={m.personId}>
                          {getPersonName(m.personId)} ({m.role})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                    className="w-full px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Status</label>
                  <select
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                    className="w-full px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Blocked">Blocked</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Reminder Override</label>
                  <select
                    value={taskReminderPreset}
                    onChange={(e) => setTaskReminderPreset(e.target.value as ReminderPreset)}
                    className="w-full px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  >
                    <option value="none">No reminder / At scheduled time</option>
                    <option value="15m">15m before</option>
                    <option value="30m">30m before</option>
                    <option value="1h">1h before</option>
                    <option value="1d">1d before (Default)</option>
                    <option value="2d">2d before</option>
                    <option value="1w">1w before</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Start Date</label>
                  <input
                    type="date"
                    value={taskStartDate}
                    onChange={(e) => setTaskStartDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-neutral-500 mb-1 font-medium">Due Date</label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Subtasks builder */}
              <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-neutral-500 text-[11px]">Subtasks</span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="Subtask title..."
                    className="flex-1 px-2.5 py-1 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                  <input
                    type="date"
                    value={newSubtaskDueDate}
                    onChange={(e) => setNewSubtaskDueDate(e.target.value)}
                    className="w-28 px-2 py-1 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newSubtaskTitle.trim()) return;
                      setTaskSubtasks([
                        ...taskSubtasks,
                        {
                          id: `st-${Date.now()}`,
                          title: newSubtaskTitle.trim(),
                          dueDate: newSubtaskDueDate || undefined,
                          completed: false,
                        },
                      ]);
                      setNewSubtaskTitle('');
                      setNewSubtaskDueDate('');
                    }}
                    className="px-2.5 py-1 bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg text-xs font-semibold hover:bg-neutral-300"
                  >
                    Add
                  </button>
                </div>

                {taskSubtasks.length > 0 && (
                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {taskSubtasks.map((st, idx) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between p-1 rounded bg-neutral-100 dark:bg-neutral-800 text-[11px]"
                      >
                        <span className="truncate">{st.title}</span>
                        <button
                          type="button"
                          onClick={() => setTaskSubtasks(taskSubtasks.filter((_, i) => i !== idx))}
                          className="text-neutral-400 hover:text-red-500 ml-2"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setIsTaskModalOpen(false)}
                className="px-3 py-1.5 text-neutral-500 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold"
              >
                {editingTask ? 'Save Task' : 'Create Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Milestone Modal */}
      {isMilestoneModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm animate-in fade-in duration-100">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!milestoneTitle.trim() || !milestoneDueDate) return;

              if (editingMilestone) {
                updateProjectMilestone(liveProject.id, editingMilestone.id, {
                  title: milestoneTitle.trim(),
                  dueDate: milestoneDueDate,
                  description: milestoneDesc.trim() || undefined,
                  reminderSetting: {
                    preset: milestoneReminderPreset,
                    enabled: milestoneReminderPreset !== 'none',
                  },
                });
              } else {
                addMilestoneToProject(liveProject.id, {
                  projectId: liveProject.id,
                  title: milestoneTitle.trim(),
                  dueDate: milestoneDueDate,
                  description: milestoneDesc.trim() || undefined,
                  status: 'Pending',
                  reminderSetting: {
                    preset: milestoneReminderPreset,
                    enabled: milestoneReminderPreset !== 'none',
                  },
                });
              }
              setIsMilestoneModalOpen(false);
            }}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                {editingMilestone ? 'Edit Milestone' : 'Add Project Milestone'}
              </h3>
              <button
                type="button"
                onClick={() => setIsMilestoneModalOpen(false)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Milestone Title *</label>
                <input
                  type="text"
                  required
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  placeholder="e.g. Initial AI model validation in live job site"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Due Date *</label>
                <input
                  type="date"
                  required
                  value={milestoneDueDate}
                  onChange={(e) => setMilestoneDueDate(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Description</label>
                <textarea
                  rows={2}
                  value={milestoneDesc}
                  onChange={(e) => setMilestoneDesc(e.target.value)}
                  placeholder="Expected outcome or milestone gates..."
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Reminder Alert</label>
                <select
                  value={milestoneReminderPreset}
                  onChange={(e) => setMilestoneReminderPreset(e.target.value as ReminderPreset)}
                  className="w-full px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                >
                  <option value="none">No reminder</option>
                  <option value="15m">15m before</option>
                  <option value="1h">1h before</option>
                  <option value="1d">1d before</option>
                  <option value="2d">2d before (Default)</option>
                  <option value="1w">1w before</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setIsMilestoneModalOpen(false)}
                className="px-3 py-1.5 text-neutral-500 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold"
              >
                {editingMilestone ? 'Save Milestone' : 'Add Milestone'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Team Member Modal */}
      {isAddMemberOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm animate-in fade-in duration-100">
          <form
            onSubmit={handleAddTeamMember}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                Add Team Member from Network
              </h3>
              <button
                type="button"
                onClick={() => setIsAddMemberOpen(false)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Select Person *</label>
                <select
                  required
                  value={newMemberPersonId}
                  onChange={(e) => setNewMemberPersonId(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs font-medium"
                >
                  <option value="">-- Choose person from network --</option>
                  {people
                    .filter((p) => !(liveProject.teamMembers || []).some((m) => m.personId === p.id))
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.profession} · {p.company || 'Independent'})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Role in Project</label>
                <select
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value as ProjectRole)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                >
                  <option value="Collaborator">Collaborator</option>
                  <option value="Lead Developer">Lead Developer</option>
                  <option value="Advisor">Advisor</option>
                  <option value="Designer">Designer</option>
                  <option value="Researcher">Researcher</option>
                  <option value="Investor">Investor</option>
                  <option value="Domain Expert">Domain Expert</option>
                </select>
              </div>

              <div>
                <label className="block text-neutral-500 mb-1 font-medium">Responsibilities</label>
                <input
                  type="text"
                  value={newMemberResponsibilities}
                  onChange={(e) => setNewMemberResponsibilities(e.target.value)}
                  placeholder="e.g. Lead API design & system architecture"
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setIsAddMemberOpen(false)}
                className="px-3 py-1.5 text-neutral-500 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newMemberPersonId}
                className="px-4 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-lg text-xs font-semibold disabled:opacity-40"
              >
                Add Member
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Arrange Meeting Modal */}
      {isArrangeMeetingOpen && (
        <ArrangeMeetModal
          project={liveProject}
          isOpen={isArrangeMeetingOpen}
          onClose={() => setIsArrangeMeetingOpen(false)}
        />
      )}

      {/* Meeting Detail Modal */}
      {selectedMeetingForDetail && (
        <MeetingDetailModal
          meeting={selectedMeetingForDetail}
          project={liveProject}
          isOpen={!!selectedMeetingForDetail}
          onClose={() => setSelectedMeetingForDetail(null)}
        />
      )}
    </div>
  );
};
