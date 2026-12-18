import React, { useState, useMemo } from 'react';
import { useNetwork } from '../../context/NetworkContext';
import {
  Project,
  ProjectRole,
  ProjectMeeting,
  ProjectTask,
  ProjectSubtask,
  ProjectMilestone,
  TaskPriority,
  TaskStatus,
  ReminderPreset,
} from '../../types';
import { ArrangeMeetModal } from './ArrangeMeetModal';
import { MeetingDetailModal } from './MeetingDetailModal';
import { ResourceTaskTimeline } from './ResourceTaskTimeline';
import {
  FolderKanban,
  Plus,
  Search,
  Users,
  Building2,
  Calendar,
  CheckCircle,
  Clock,
  ArrowRight,
  ExternalLink,
  Trash2,
  Sparkles,
  Video,
  CheckSquare,
  Square,
  ChevronRight,
  ChevronDown,
  Edit2,
  Flag,
  Crown,
  Filter,
  MessageSquare,
  Send,
  MapPin,
  Save,
  List,
  GanttChartSquare,
  X,
} from 'lucide-react';

export const ProjectsView: React.FC = () => {
  const {
    projects,
    people,
    userProfile,
    projectMeetings,
    selectedProjectId,
    setSelectedProjectId,
    setSelectedPersonId,
    setActiveTab,
    openModal,
    updateProject,
    deleteProject,
    addTaskToProject,
    updateProjectTask,
    deleteProjectTask,
    addMilestoneToProject,
    updateProjectMilestone,
    deleteProjectMilestone,
    addProjectUpdate,
    addPersonToProject,
    updateProjectTeamMember,
    removePersonFromProject,
  } = useNetwork();

  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [isArrangeMeetOpen, setIsArrangeMeetOpen] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<ProjectMeeting | null>(null);

  // Tab state within the active project workspace
  const [workspaceTab, setWorkspaceTab] = useState<
    'overview' | 'tasks' | 'timeline' | 'meetings' | 'team'
  >('overview');

  // Session-persisted Timeline visualization mode (Chronological vs Task Planning)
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

  // Task filter & state inside project detail
  const [taskStatusFilter, setTaskStatusFilter] = useState('All');
  const [taskPriorityFilter, setTaskPriorityFilter] = useState('All');
  const [taskFormError, setTaskFormError] = useState<string | null>(null);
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
  const [taskSubtasks, setTaskSubtasks] = useState<{ id: string; title: string; completed: boolean; dueDate?: string }[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newSubtaskDueDate, setNewSubtaskDueDate] = useState('');
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  // Milestone modal state
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<ProjectMilestone | null>(null);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDueDate, setMilestoneDueDate] = useState('');
  const [milestoneDesc, setMilestoneDesc] = useState('');
  const [milestoneReminderPreset, setMilestoneReminderPreset] = useState<ReminderPreset>('1d');

  // New update post
  const [newUpdateContent, setNewUpdateContent] = useState('');

  // Add team member modal
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [selectedMemberPersonId, setSelectedMemberPersonId] = useState('');
  const [selectedMemberRole, setSelectedMemberRole] = useState<ProjectRole>('Collaborator');

  const statuses = ['All', 'Active', 'Planning', 'Idea', 'Completed', 'On Hold'];

  const filteredProjects = projects.filter((proj) => {
    if (proj.isArchived) return false;
    if (selectedStatus !== 'All' && proj.status !== selectedStatus) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        proj.name.toLowerCase().includes(q) ||
        proj.industry.toLowerCase().includes(q) ||
        proj.description.toLowerCase().includes(q) ||
        proj.requiredSkills.some((s) => s.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  const getPersonName = (pid?: string) => {
    if (!pid || pid === 'me') return 'You';
    const person = people.find((p) => p.id === pid);
    return person ? person.fullName : pid;
  };

  const openAddTaskModal = () => {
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
    setNewSubtaskTitle('');
    setNewSubtaskDueDate('');
    setTaskFormError(null);
    setIsTaskModalOpen(true);
  };

  const openEditTaskModal = (task: ProjectTask) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDescription(task.description || '');
    setTaskAssignee(task.assignedPersonId || '');
    setTaskStartDate(task.startDate || '');
    setTaskDueDate(task.dueDate || '');
    setTaskPriority(task.priority);
    setTaskStatus(task.status);
    setTaskReminderPreset(task.reminderSetting?.preset || '1d');
    setTaskSubtasks(task.subtasks ? [...task.subtasks] : []);
    setNewSubtaskTitle('');
    setNewSubtaskDueDate('');
    setTaskFormError(null);
    setIsTaskModalOpen(true);
  };

  const getRoleBadgeColor = (role: ProjectRole | string) => {
    if (role === 'Founder' || role === 'Co-founder')
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
    if (role === 'Advisor' || role === 'Mentor')
      return 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300';
    if (role === 'Investor' || role === 'Potential investor')
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    return 'bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-300';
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
    if (p === 'Urgent') return 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 font-bold';
    if (p === 'High') return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 font-semibold';
    if (p === 'Medium') return 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30';
    return 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-400 border-neutral-500/30';
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Detail View / Workspace if selected */}
      {selectedProject ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedProjectId(null)}
              className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1.5 font-medium"
            >
              ← Back to all projects
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-400">
                Shared project records stay synchronized with Network Graph
              </span>
            </div>
          </div>

          {/* Render the full interactive ProjectWorkspaceModal as inline workspace view */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xs overflow-hidden">
            {/* Embedded Workspace Header */}
            <div className="p-6 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/20">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                      {selectedProject.name}
                    </h1>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${getStatusColor(
                        selectedProject.status
                      )}`}
                    >
                      {selectedProject.status}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-400 font-medium px-2.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">
                      <Crown className="w-3.5 h-3.5 text-amber-500" />
                      <span>Owner: {getPersonName(selectedProject.ownerPersonId || 'me')}</span>
                    </span>
                  </div>
                  <div className="text-xs text-neutral-500 font-mono">
                    Industry: {selectedProject.industry} · Start: {selectedProject.startDate || 'N/A'} · Target: {selectedProject.targetDate || 'N/A'}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsArrangeMeetOpen(true)}
                    className="px-3.5 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-1.5 shadow-xs"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Arrange Meet</span>
                  </button>
                  {selectedProject.website && (
                    <a
                      href={/^https?:\/\//i.test(selectedProject.website) ? selectedProject.website : undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 border border-neutral-200 dark:border-neutral-700 text-xs rounded-lg flex items-center gap-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Website</span>
                    </a>
                  )}
                  <button
                    onClick={() => openModal('EDIT_PROJECT', { project: selectedProject })}
                    className="px-3 py-2 bg-neutral-100 dark:bg-neutral-800 text-xs font-medium rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700"
                  >
                    Edit Details
                  </button>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex items-center gap-1.5 mt-6 border-b border-neutral-200 dark:border-neutral-800 overflow-x-auto text-xs pb-0">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'tasks', label: `Tasks (${selectedProject.tasks?.length || 0})` },
                  { id: 'timeline', label: 'Timeline' },
                  {
                    id: 'meetings',
                    label: `Meetings (${
                      projectMeetings.filter((m) => m.projectId === selectedProject.id).length
                    })`,
                  },
                  { id: 'team', label: `Team (${selectedProject.teamMembers?.length || 0})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setWorkspaceTab(tab.id as any)}
                    className={`py-2.5 px-4 font-medium border-b-2 transition-colors whitespace-nowrap text-xs ${
                      workspaceTab === tab.id
                        ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-semibold'
                        : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* In-Page Tab Views */}
            <div className="p-6 space-y-6">
              {workspaceTab === 'overview' && (
                <div className="space-y-6">
                  {/* Progress & Milestone summary */}
                  {(() => {
                    const tasksList = selectedProject.tasks || [];
                    const completedTasks = tasksList.filter((t) => t.status === 'Completed').length;
                    const percent = tasksList.length > 0 ? Math.round((completedTasks / tasksList.length) * 100) : 0;
                    const pendingMilestones = (selectedProject.milestones || [])
                      .filter((m) => m.status !== 'Completed')
                      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
                    const nextMs = pendingMilestones[0];
                    const meetingsList = projectMeetings.filter((m) => m.projectId === selectedProject.id);
                    const today = new Date().toISOString().split('T')[0];
                    const nextMeet = meetingsList.find(
                      (m) => m.meetingStatus !== 'Completed' && (m.date >= today || m.meetingStatus === 'Scheduled')
                    );

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                            Project Task Progress
                          </div>
                          <div className="flex items-center justify-between text-xs font-bold text-neutral-900 dark:text-white mb-1.5">
                            <span>{percent}% Complete</span>
                            <span className="text-neutral-500 font-normal">
                              {completedTasks} / {tasksList.length} tasks
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full transition-all"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                            Upcoming Milestone
                          </div>
                          {nextMs ? (
                            <div>
                              <div className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                                {nextMs.title}
                              </div>
                              <div className="text-[11px] text-amber-600 dark:text-amber-400 font-mono mt-0.5 flex items-center gap-1">
                                <Flag className="w-3 h-3" />
                                <span>Due {nextMs.dueDate}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="text-xs text-neutral-400 italic">No pending milestones</div>
                          )}
                        </div>

                        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                            Next Scheduled Meeting
                          </div>
                          {nextMeet ? (
                            <div>
                              <div className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                                {nextMeet.title}
                              </div>
                              <div className="text-[11px] text-sky-600 dark:text-sky-400 font-mono mt-0.5 flex items-center gap-1">
                                <Video className="w-3 h-3" />
                                <span>{nextMeet.date} · {nextMeet.startTime}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-neutral-400 italic">None scheduled</span>
                              <button
                                onClick={() => setIsArrangeMeetOpen(true)}
                                className="text-xs text-teal-600 dark:text-teal-400 font-semibold hover:underline"
                              >
                                + Arrange
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Overview text */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                      About Project
                    </h3>
                    <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                      {selectedProject.description}
                    </p>
                    {selectedProject.objective && (
                      <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-xl text-xs text-neutral-700 dark:text-neutral-300 border border-neutral-200/60 dark:border-neutral-800">
                        <span className="font-semibold block mb-0.5">Primary Objective:</span>
                        {selectedProject.objective}
                      </div>
                    )}
                  </div>

                  {/* Updates list and post input */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Recent Project Updates</span>
                    </h3>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newUpdateContent.trim()) return;
                        addProjectUpdate(selectedProject.id, newUpdateContent.trim(), userProfile.fullName);
                        setNewUpdateContent('');
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={newUpdateContent}
                        onChange={(e) => setNewUpdateContent(e.target.value)}
                        placeholder="Log recent progress or engineering update..."
                        className="flex-1 px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800"
                      >
                        Post
                      </button>
                    </form>

                    <div className="space-y-2">
                      {(selectedProject.updates || []).map((u) => (
                        <div
                          key={u.id}
                          className="p-3 rounded-xl bg-neutral-50/60 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between text-neutral-500 text-[11px]">
                            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                              {u.authorName}
                            </span>
                            <span className="font-mono">{u.date}</span>
                          </div>
                          <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed">
                            {u.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tasks Tab */}
              {workspaceTab === 'tasks' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200/80 dark:border-neutral-700">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <div className="flex items-center gap-1 text-neutral-500">
                        <Filter className="w-3.5 h-3.5" />
                        <span className="text-[11px] font-semibold">Status:</span>
                      </div>
                      <select
                        value={taskStatusFilter}
                        onChange={(e) => setTaskStatusFilter(e.target.value)}
                        className="px-2 py-1 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded text-xs"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Not Started">Not Started</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Blocked">Blocked</option>
                        <option value="Completed">Completed</option>
                      </select>

                      <div className="flex items-center gap-1 text-neutral-500 ml-1">
                        <span className="text-[11px] font-semibold">Priority:</span>
                      </div>
                      <select
                        value={taskPriorityFilter}
                        onChange={(e) => setTaskPriorityFilter(e.target.value)}
                        className="px-2 py-1 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded text-xs"
                      >
                        <option value="All">All Priorities</option>
                        <option value="Urgent">Urgent</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>

                    <button
                      onClick={openAddTaskModal}
                      className="px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Add Task</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {(selectedProject.tasks || [])
                      .filter((t) => {
                        if (taskStatusFilter !== 'All' && t.status !== taskStatusFilter) return false;
                        if (taskPriorityFilter !== 'All' && t.priority !== taskPriorityFilter) return false;
                        return true;
                      })
                      .map((task) => (
                        <div
                          key={task.id}
                          className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/40 shadow-xs flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <button
                              onClick={() => {
                                const nextStatus = task.status === 'Completed' ? 'In Progress' : 'Completed';
                                updateProjectTask(selectedProject.id, task.id, {
                                  status: nextStatus,
                                  completedAt: nextStatus === 'Completed' ? new Date().toISOString() : undefined,
                                });
                              }}
                              className="mt-0.5 text-neutral-400 hover:text-emerald-500"
                            >
                              {task.status === 'Completed' ? (
                                <CheckSquare className="w-4 h-4 text-emerald-500" />
                              ) : (
                                <Square className="w-4 h-4" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-xs font-semibold ${
                                    task.status === 'Completed' ? 'line-through text-neutral-400' : 'text-neutral-900 dark:text-white'
                                  }`}
                                >
                                  {task.title}
                                </span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getPriorityBadge(task.priority)}`}>
                                  {task.priority}
                                </span>
                                <span className={`text-[10px] px-2 py-0.5 rounded border font-medium ${getStatusColor(task.status)}`}>
                                  {task.status}
                                </span>
                              </div>

                              {task.description && (
                                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                                  {task.description}
                                </p>
                              )}

                              <div className="flex items-center gap-3 text-[11px] text-neutral-400 font-mono mt-2">
                                <span>
                                  Assignee:{' '}
                                  {task.assignedPersonId
                                    ? getPersonName(task.assignedPersonId)
                                    : 'Unassigned'}
                                </span>
                                {task.dueDate && <span>Due: {task.dueDate}</span>}
                                {task.subtasks && task.subtasks.length > 0 && (
                                  <span>
                                    {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length} subtasks
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => openEditTaskModal(task)}
                              className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteProjectTask(selectedProject.id, task.id)}
                              className="p-1.5 text-neutral-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Timeline Tab */}
              {workspaceTab === 'timeline' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                        Project Timeline
                      </h3>

                      {/* View Switcher: Chronological vs Task Planning */}
                      <div
                        role="tablist"
                        aria-label="Timeline visualization mode"
                        className="inline-flex items-center p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700"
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

                    <button
                      onClick={() => {
                        setEditingMilestone(null);
                        setMilestoneTitle('');
                        setMilestoneDueDate(new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]);
                        setMilestoneDesc('');
                        setMilestoneReminderPreset('1d');
                        setIsMilestoneModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Milestone</span>
                    </button>
                  </div>

                  {timelineViewMode === 'chronological' ? (
                    <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-neutral-200 dark:before:bg-neutral-800">
                      {/* Unified chronological list */}
                      {[
                        ...(selectedProject.startDate
                          ? [{ date: selectedProject.startDate, title: 'Project Kickoff', type: 'start', status: undefined as string | undefined }]
                          : []),
                        ...(selectedProject.milestones || []).map((m) => ({
                          date: m.dueDate,
                          title: `Milestone: ${m.title}`,
                          type: 'milestone',
                          status: m.status as string | undefined,
                        })),
                        ...(selectedProject.tasks || [])
                          .filter((t) => t.dueDate)
                          .map((t) => ({
                            date: t.dueDate!,
                            title: `Task Deadline: ${t.title}`,
                            type: 'task',
                            status: t.status as string | undefined,
                          })),
                        ...projectMeetings
                          .filter((m) => m.projectId === selectedProject.id)
                          .map((m) => ({
                            date: m.date,
                            title: `Meeting: ${m.title} (${m.startTime})`,
                            type: 'meeting',
                            status: m.meetingStatus as string | undefined,
                          })),
                        ...(selectedProject.targetDate
                          ? [{ date: selectedProject.targetDate, title: 'Target Completion Date', type: 'target', status: undefined as string | undefined }]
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
                                <span className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${getStatusColor(evt.status)}`}>
                                  {evt.status}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <ResourceTaskTimeline
                      project={selectedProject}
                      allProjects={projects}
                      onSelectProject={(pid) => setSelectedProjectId(pid)}
                      people={people}
                      userProfile={userProfile}
                      onEditTask={openEditTaskModal}
                      onAddTask={openAddTaskModal}
                      onUpdateTask={updateProjectTask}
                    />
                  )}
                </div>
              )}

              {/* Meetings Tab */}
              {workspaceTab === 'meetings' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                      Scheduled Project Meetings
                    </h3>
                    <button
                      onClick={() => setIsArrangeMeetOpen(true)}
                      className="px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-1.5"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>+ Arrange Meet</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {projectMeetings
                      .filter((m) => m.projectId === selectedProject.id)
                      .map((meet) => (
                        <div
                          key={meet.id}
                          onClick={() => setSelectedMeeting(meet)}
                          className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 hover:border-neutral-400 cursor-pointer space-y-1.5 transition-all shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-semibold text-xs text-neutral-900 dark:text-white">
                              {meet.title}
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300 font-medium">
                              {meet.meetingType || 'Online'}
                            </span>
                          </div>
                          <div className="text-xs text-neutral-500 font-mono">
                            {meet.date} · {meet.startTime} ({meet.durationMinutes || 60}m)
                          </div>
                          {meet.venueName && (
                            <div className="text-[11px] text-neutral-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-red-500" />
                              <span>{meet.venueName}</span>
                            </div>
                          )}
                          <div className="text-[11px] text-teal-600 dark:text-teal-400 pt-1">
                            {meet.participantIds.length} attendees · Click to view details
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Team Tab */}
              {workspaceTab === 'team' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                      Team & Attached Network ({selectedProject.teamMembers?.length || 0})
                    </h3>
                    <button
                      onClick={() => setIsAddMemberOpen(true)}
                      className="px-3 py-1.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Assign Person</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {selectedProject.teamMembers?.map((member, idx) => {
                      const isOwnerMember = member.personId === (selectedProject.ownerPersonId || 'me');
                      const assignedCount = (selectedProject.tasks || []).filter(
                        (t) => t.assignedPersonId === member.personId
                      ).length;

                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 flex flex-col justify-between space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1">
                                {isOwnerMember && <Crown className="w-3 h-3 text-amber-500" />}
                                <span>{getPersonName(member.personId)}</span>
                              </div>
                              <div className="text-[11px] text-neutral-500">
                                {assignedCount} active task{assignedCount !== 1 ? 's' : ''}
                              </div>
                            </div>
                            <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${getRoleBadgeColor(member.role)}`}>
                              {member.role}
                            </span>
                          </div>

                          {member.personId !== 'me' && (
                            <div className="flex items-center justify-between pt-1 border-t border-neutral-200/60 dark:border-neutral-700/60 text-xs">
                              <button
                                onClick={() => {
                                  setSelectedPersonId(member.personId);
                                  setActiveTab('people');
                                }}
                                className="text-teal-600 dark:text-teal-400 hover:underline"
                              >
                                View Profile
                              </button>
                              <button
                                onClick={() => removePersonFromProject(selectedProject.id, member.personId)}
                                className="text-neutral-400 hover:text-red-500"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Project Directory List */
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-serif text-2xl md:text-3xl font-normal tracking-tight text-[#202723] dark:text-[#F1F2EC]">
                Projects & Ventures
              </h1>
              <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] mt-0.5">
                Active initiatives, research, and collaborative ventures with your network
              </p>
            </div>

            <button
              onClick={() => openModal('ADD_PROJECT')}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#244B3B] hover:bg-[#1B3A2E] text-white text-xs font-semibold rounded-xl transition-all shadow-xs self-start sm:self-auto active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Project</span>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-4 shadow-2xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#737B75] dark:text-[#A8B2A9] absolute left-3.5 top-1/2 -translate-y-1/2 stroke-[1.8]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects by name, industry, description, or required skill..."
                className="w-full pl-9 pr-4 py-2 bg-[#F6F5F1] dark:bg-[#1B211D] border border-[#E6E5DF] dark:border-[#354139] rounded-xl text-xs text-[#202723] dark:text-[#F1F2EC] placeholder-[#737B75] dark:placeholder-[#A8B2A9] focus:outline-none focus:ring-1 focus:ring-[#527563]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 no-scrollbar">
              <span className="text-[#737B75] text-[11px] mr-1 shrink-0 font-medium">Status:</span>
              {statuses.map((st) => (
                <button
                  key={st}
                  onClick={() => setSelectedStatus(st)}
                  className={`px-3 py-1 rounded-lg transition-colors whitespace-nowrap text-xs ${
                    selectedStatus === st
                      ? 'bg-[#244B3B] text-white dark:bg-[#A9D1B4] dark:text-[#151916] font-semibold shadow-2xs'
                      : 'bg-[#F0EFEA] text-[#737B75] dark:bg-[#1B211D] dark:text-[#A8B2A9] hover:bg-[#eae8e1]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Projects Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((proj) => {
              const tasksList = proj.tasks || [];
              const completedTasks = tasksList.filter((t) => t.status === 'Completed').length;
              const percent = tasksList.length > 0 ? Math.round((completedTasks / tasksList.length) * 100) : 0;
              const nextMeet = projectMeetings.find(
                (m) => m.projectId === proj.id && m.meetingStatus !== 'Completed'
              );
              const nextMs = (proj.milestones || []).find((m) => m.status !== 'Completed');

              return (
                <div
                  key={proj.id}
                  onClick={() => setSelectedProjectId(proj.id)}
                  className="bg-white dark:bg-[#222A25] border border-[#E6E5DF] dark:border-[#354139] rounded-2xl p-5 hover:border-[#527563] dark:hover:border-[#6F987E] transition-all cursor-pointer shadow-2xs flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-[10px] uppercase font-semibold tracking-wider text-[#737B75] dark:text-[#A8B2A9]">
                        {proj.industry}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${getStatusColor(
                          proj.status
                        )}`}
                      >
                        {proj.status}
                      </span>
                    </div>

                    <h3 className="font-serif text-lg font-normal text-[#202723] dark:text-[#F1F2EC] group-hover:text-[#244B3B] dark:group-hover:text-[#A9D1B4] transition-colors">
                      {proj.name}
                    </h3>

                    <p className="text-xs text-[#737B75] dark:text-[#A8B2A9] mt-1 line-clamp-2 leading-relaxed">
                      {proj.description}
                    </p>

                    {/* Owner & Progress Indicator */}
                    <div className="mt-3 pt-3 border-t border-[#E6E5DF]/60 dark:border-[#354139]/60 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-[#737B75] dark:text-[#A8B2A9]">
                        <span className="flex items-center gap-1 font-medium text-[#202723] dark:text-[#F1F2EC]">
                          <Crown className="w-3 h-3 text-[#527563] dark:text-[#A9D1B4]" />
                          <span>Owner: {getPersonName(proj.ownerPersonId || 'me')}</span>
                        </span>
                        <span className="font-mono tabular-nums">{percent}% ({completedTasks}/{tasksList.length})</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#E6EEE7] dark:bg-[#2A3A30] overflow-hidden">
                        <div
                          className="h-full bg-[#244B3B] dark:bg-[#A9D1B4] rounded-full transition-all"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    {/* Next meeting or milestone info */}
                    {(nextMeet || nextMs) && (
                      <div className="mt-2.5 text-[11px] text-[#737B75] dark:text-[#A8B2A9] flex items-center gap-2">
                        {nextMeet ? (
                          <span className="flex items-center gap-1 text-[#527563] dark:text-[#A9D1B4] font-mono">
                            <Video className="w-3 h-3 stroke-[1.8]" />
                            <span>Meet: {nextMeet.date}</span>
                          </span>
                        ) : nextMs ? (
                          <span className="flex items-center gap-1 text-[#6d5b32] dark:text-[#e8d5b5] font-mono">
                            <Flag className="w-3 h-3 stroke-[1.8]" />
                            <span>Milestone: {nextMs.dueDate}</span>
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>

                  {/* Team count & date footer */}
                  <div className="mt-4 pt-3 border-t border-[#E6E5DF]/60 dark:border-[#354139]/60 flex items-center justify-between text-xs text-[#737B75] dark:text-[#A8B2A9]">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 stroke-[1.8]" />
                      <span>{proj.teamMembers?.length || 0} attached</span>
                    </div>
                    <div className="flex items-center gap-1 font-medium text-[11px]">
                      <span>Open Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform stroke-[1.8]" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Task Modal */}
      {isTaskModalOpen && selectedProject && (
        <div className="fixed inset-0 z-60 bg-black/60 flex items-center justify-center p-4">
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
                const ok = updateProjectTask(selectedProject.id, editingTask.id, {
                  title: taskTitle.trim(),
                  description: taskDescription.trim() || undefined,
                  assignedPersonId: taskAssignee || undefined,
                  startDate: taskStartDate || undefined,
                  dueDate: taskDueDate || undefined,
                  priority: taskPriority,
                  status: taskStatus,
                  subtasks: taskSubtasks,
                  reminderSetting: { preset: taskReminderPreset, enabled: taskReminderPreset !== 'none' },
                });
                if (!ok) {
                  setTaskFormError('Failed to save task changes. Please verify dates and try again.');
                  return;
                }
              } else {
                addTaskToProject(selectedProject.id, {
                  projectId: selectedProject.id,
                  title: taskTitle.trim(),
                  description: taskDescription.trim() || undefined,
                  assignedPersonId: taskAssignee || undefined,
                  startDate: taskStartDate || undefined,
                  dueDate: taskDueDate || undefined,
                  priority: taskPriority,
                  status: taskStatus,
                  subtasks: taskSubtasks,
                  reminderSetting: { preset: taskReminderPreset, enabled: taskReminderPreset !== 'none' },
                });
              }
              setIsTaskModalOpen(false);
            }}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                {editingTask ? 'Edit Task' : '+ Add Project Task'}
              </h3>
              <button
                type="button"
                onClick={() => setIsTaskModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {taskFormError && (
              <div className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
                {taskFormError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Task Title *
              </label>
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={taskDescription}
                onChange={(e) => setTaskDescription(e.target.value)}
                placeholder="Specific details, context, or expectations..."
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Assignee
                </label>
                <select
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                >
                  <option value="">Unassigned</option>
                  <option value="me">You ({userProfile.fullName})</option>
                  {(selectedProject.teamMembers || [])
                    .filter((m) => m.personId !== 'me')
                    .map((m) => (
                      <option key={m.personId} value={m.personId}>
                        {getPersonName(m.personId)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Priority
                </label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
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
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Status
                </label>
                <select
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Reminder Override
                </label>
                <select
                  value={taskReminderPreset}
                  onChange={(e) => setTaskReminderPreset(e.target.value as ReminderPreset)}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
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
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={taskStartDate}
                  onChange={(e) => {
                    setTaskStartDate(e.target.value);
                    setTaskFormError(null);
                  }}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => {
                    setTaskDueDate(e.target.value);
                    setTaskFormError(null);
                  }}
                  className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
              </div>
            </div>

            {/* Subtasks builder */}
            <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
              <span className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                Subtasks
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Subtask title..."
                  className="flex-1 px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
                />
                <input
                  type="date"
                  value={newSubtaskDueDate}
                  onChange={(e) => setNewSubtaskDueDate(e.target.value)}
                  className="w-28 px-2 py-1.5 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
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
                  className="px-2.5 py-1.5 bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200 rounded-lg text-xs font-semibold hover:bg-neutral-300 dark:hover:bg-neutral-600"
                >
                  Add
                </button>
              </div>
              {taskSubtasks.length > 0 && (
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {taskSubtasks.map((st, idx) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between px-2 py-1 rounded bg-neutral-100 dark:bg-neutral-800 text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setTaskSubtasks(
                            taskSubtasks.map((s, i) =>
                              i === idx ? { ...s, completed: !s.completed } : s
                            )
                          )
                        }
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
                      >
                        {st.completed ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        )}
                        <span className={`truncate ${st.completed ? 'line-through text-neutral-400' : ''}`}>
                          {st.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTaskSubtasks(taskSubtasks.filter((_, i) => i !== idx))}
                        className="text-neutral-400 hover:text-red-500 ml-2 shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setIsTaskModalOpen(false)}
                className="px-3 py-1.5 text-xs text-neutral-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg"
              >
                Save Task
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Milestone Modal */}
      {isMilestoneModalOpen && selectedProject && (
        <div className="fixed inset-0 z-60 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!milestoneTitle.trim() || !milestoneDueDate) return;
              if (editingMilestone) {
                updateProjectMilestone(selectedProject.id, editingMilestone.id, {
                  title: milestoneTitle.trim(),
                  dueDate: milestoneDueDate,
                  description: milestoneDesc.trim() || undefined,
                  reminderSetting: { preset: milestoneReminderPreset, enabled: milestoneReminderPreset !== 'none' },
                });
              } else {
                addMilestoneToProject(selectedProject.id, {
                  projectId: selectedProject.id,
                  title: milestoneTitle.trim(),
                  dueDate: milestoneDueDate,
                  description: milestoneDesc.trim() || undefined,
                  status: 'Pending',
                  reminderSetting: { preset: milestoneReminderPreset, enabled: milestoneReminderPreset !== 'none' },
                });
              }
              setIsMilestoneModalOpen(false);
            }}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                {editingMilestone ? 'Edit Milestone' : '+ Add Milestone'}
              </h3>
              <button
                type="button"
                onClick={() => setIsMilestoneModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-700"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Milestone Title *
              </label>
              <input
                type="text"
                required
                value={milestoneTitle}
                onChange={(e) => setMilestoneTitle(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Target Date *
              </label>
              <input
                type="date"
                required
                value={milestoneDueDate}
                onChange={(e) => setMilestoneDueDate(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setIsMilestoneModalOpen(false)}
                className="px-3 py-1.5 text-xs text-neutral-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg"
              >
                Save Milestone
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Member Assign Modal */}
      {isAddMemberOpen && selectedProject && (
        <div className="fixed inset-0 z-60 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!selectedMemberPersonId) return;
              addPersonToProject(selectedProject.id, {
                personId: selectedMemberPersonId,
                role: selectedMemberRole,
                dateAdded: new Date().toISOString().split('T')[0],
                status: 'Active',
              });
              setIsAddMemberOpen(false);
              setSelectedMemberPersonId('');
            }}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                + Assign Network Contact to Project
              </h3>
              <button
                type="button"
                onClick={() => setIsAddMemberOpen(false)}
                className="text-neutral-400 hover:text-neutral-700"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Select Person *
              </label>
              <select
                required
                value={selectedMemberPersonId}
                onChange={(e) => setSelectedMemberPersonId(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
              >
                <option value="">-- Choose person from network --</option>
                {people
                  .filter((p) => !(selectedProject.teamMembers || []).some((m) => m.personId === p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.profession} · {p.company})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Role *
              </label>
              <select
                value={selectedMemberRole}
                onChange={(e) => setSelectedMemberRole(e.target.value as ProjectRole)}
                className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs"
              >
                <option value="Co-founder">Co-founder</option>
                <option value="Tech Lead">Tech Lead</option>
                <option value="Lead Architect">Lead Architect</option>
                <option value="Collaborator">Collaborator</option>
                <option value="Advisor">Advisor</option>
                <option value="Investor">Investor</option>
                <option value="Designer">Designer</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setIsAddMemberOpen(false)}
                className="px-3 py-1.5 text-xs text-neutral-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedMemberPersonId}
                className="px-4 py-2 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                Assign
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Arrange Meet Modal */}
      {selectedProject && isArrangeMeetOpen && (
        <ArrangeMeetModal
          project={selectedProject}
          isOpen={isArrangeMeetOpen}
          onClose={() => setIsArrangeMeetOpen(false)}
        />
      )}

      {/* Meeting Detail Modal */}
      {selectedProject && selectedMeeting && (
        <MeetingDetailModal
          project={selectedProject}
          meeting={selectedMeeting}
          isOpen={Boolean(selectedMeeting)}
          onClose={() => setSelectedMeeting(null)}
        />
      )}
    </div>
  );
};
