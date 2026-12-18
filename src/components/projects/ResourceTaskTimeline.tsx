import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Project, ProjectTask, Person, UserProfile, TaskStatus } from '../../types';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  Crown,
  Filter,
  Eye,
  EyeOff,
  Flag,
  Play,
  Plus,
  Users,
  Crosshair,
  AlertCircle,
  Check,
  GripVertical,
} from 'lucide-react';

type ZoomLevel = 'day' | 'week' | 'month';

interface ResourceTaskTimelineProps {
  project: Project;
  allProjects?: Project[];
  onSelectProject?: (projectId: string) => void;
  people: Person[];
  userProfile: UserProfile;
  onEditTask: (task: ProjectTask) => void;
  onAddTask?: () => void;
  onUpdateTask: (projectId: string, taskId: string, updates: Partial<ProjectTask>) => boolean;
  compact?: boolean;
}

interface ResourceRow {
  id: string; // personId or '__unassigned__'
  name: string;
  role: string;
  subtitle?: string;
  photo?: string;
  isOwner?: boolean;
  isUnassigned?: boolean;
  tasks: ProjectTask[];
}

interface PositionedTask {
  task: ProjectTask;
  kind: 'range' | 'due-only' | 'start-only';
  startMs: number;
  endMs: number;
  leftPx: number;
  widthPx: number;
  lane: number;
}

interface DragState {
  task: ProjectTask;
  mode: 'move' | 'resize-start' | 'resize-end';
  startClientX: number;
  initialStartMs: number | null;
  initialDueMs: number | null;
  deltaDays: number;
  hasMoved: boolean;
}

const MS_PER_DAY = 86_400_000;
const LANE_HEIGHT = 38;
const LANE_GAP = 6;
const ROW_PADDING_Y = 10;
const MIN_ROW_HEIGHT = 60;

const ZOOM_CONFIG: Record<
  ZoomLevel,
  {
    pxPerDay: number;
    beforeDays: number;
    afterDays: number;
    stepDays: number;
    label: string;
  }
> = {
  day: {
    pxPerDay: 42,
    beforeDays: 21,
    afterDays: 42,
    stepDays: 14,
    label: 'Day',
  },
  week: {
    pxPerDay: 22,
    beforeDays: 49,
    afterDays: 91,
    stepDays: 28,
    label: 'Week',
  },
  month: {
    pxPerDay: 7,
    beforeDays: 120,
    afterDays: 245,
    stepDays: 90,
    label: 'Month',
  },
};

const TASK_PALETTE = [
  {
    bar: 'bg-[#E3ECF5] dark:bg-[#223446] border-[#9BB7D4] dark:border-[#496F94] text-[#1D3B58] dark:text-[#D9E8F7]',
    accent: 'bg-[#46729E] dark:bg-[#7EAAD4]',
  },
  {
    bar: 'bg-[#E2EFE7] dark:bg-[#1E352A] border-[#93BFA6] dark:border-[#45785D] text-[#1C402E] dark:text-[#D4EFE0]',
    accent: 'bg-[#2E6B4E] dark:bg-[#76B996]',
  },
  {
    bar: 'bg-[#E0F0F0] dark:bg-[#1C3538] border-[#8EC0C2] dark:border-[#41787C] text-[#1A4245] dark:text-[#D2EFF0]',
    accent: 'bg-[#2E7478] dark:bg-[#6EB9BE]',
  },
  {
    bar: 'bg-[#ECE7F5] dark:bg-[#2E2740] border-[#B8A8D9] dark:border-[#6A5A94] text-[#392959] dark:text-[#E5DDF7]',
    accent: 'bg-[#6A549E] dark:bg-[#A692D6]',
  },
  {
    bar: 'bg-[#F5ECD9] dark:bg-[#3A301D] border-[#D9BA82] dark:border-[#8C6F3C] text-[#543E16] dark:text-[#F5E4C3]',
    accent: 'bg-[#A67A2E] dark:bg-[#D9B166]',
  },
  {
    bar: 'bg-[#F4E6E2] dark:bg-[#3B2622] border-[#D6A69B] dark:border-[#8B5347] text-[#592920] dark:text-[#F4DCD7]',
    accent: 'bg-[#A35444] dark:bg-[#D98C7C]',
  },
];

function parseISODate(iso?: string): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  const ms = Date.UTC(y, m - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return ms;
}

function formatISODate(utcMs: number): string {
  const dt = new Date(utcMs);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatShortDate(utcMs: number): string {
  const dt = new Date(utcMs);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatMonthYear(utcMs: number): string {
  const dt = new Date(utcMs);
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function formatMonthShort(utcMs: number): string {
  const dt = new Date(utcMs);
  return dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

function formatWeekdayShort(utcMs: number): string {
  const dt = new Date(utcMs);
  return dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

function getTodayUtcMs(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

function addDays(utcMs: number, days: number): number {
  return utcMs + days * MS_PER_DAY;
}

function diffDays(aUtcMs: number, bUtcMs: number): number {
  return Math.round((aUtcMs - bUtcMs) / MS_PER_DAY);
}

function snapToMonday(utcMs: number): number {
  const day = new Date(utcMs).getUTCDay(); // 0=Sun..6=Sat
  const offset = day === 0 ? -6 : 1 - day;
  return addDays(utcMs, offset);
}

function snapToMonthStart(utcMs: number): number {
  const dt = new Date(utcMs);
  return Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1);
}

function getStableTaskStyle(taskId: string) {
  let hash = 2166136261;
  for (let i = 0; i < taskId.length; i++) {
    hash ^= taskId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = Math.abs(hash) % TASK_PALETTE.length;
  return TASK_PALETTE[idx];
}

function getInitials(name: string): string {
  return name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function computeInitialAnchor(project: Project): number {
  const todayMs = getTodayUtcMs();
  const tasks = project.tasks || [];
  const activeDates: number[] = [];
  const allDates: number[] = [];

  tasks.forEach((t) => {
    const s = parseISODate(t.startDate);
    const e = parseISODate(t.dueDate);
    if (s !== null) {
      allDates.push(s);
      if (t.status !== 'Completed') activeDates.push(s);
    }
    if (e !== null) {
      allDates.push(e);
      if (t.status !== 'Completed') activeDates.push(e);
    }
  });

  const targetList = activeDates.length > 0 ? activeDates : allDates;
  if (targetList.length === 0) return todayMs;

  const minMs = Math.min(...targetList);
  const maxMs = Math.max(...targetList);
  // If today is within 14 days of the active task span, anchor near today; otherwise center on tasks
  if (todayMs >= addDays(minMs, -14) && todayMs <= addDays(maxMs, 14)) {
    return Math.round((minMs + maxMs) / 2 / MS_PER_DAY) * MS_PER_DAY;
  }
  return Math.round((minMs + maxMs) / 2 / MS_PER_DAY) * MS_PER_DAY;
}

export const ResourceTaskTimeline: React.FC<ResourceTaskTimelineProps> = ({
  project,
  allProjects,
  onSelectProject,
  people,
  userProfile,
  onEditTask,
  onAddTask,
  onUpdateTask,
  compact = false,
}) => {
  const todayUtcMs = useMemo(() => getTodayUtcMs(), []);

  // Session-preserved zoom level
  const [zoom, setZoom] = useState<ZoomLevel>(() => {
    try {
      const saved = sessionStorage.getItem('kith_planner_zoom');
      if (saved === 'day' || saved === 'week' || saved === 'month') return saved;
    } catch {
      // ignore storage errors
    }
    return 'week';
  });

  const [anchorUtcMs, setAnchorUtcMs] = useState<number>(() => computeInitialAnchor(project));
  const [memberFilter, setMemberFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [hideCompleted, setHideCompleted] = useState<boolean>(false);

  const [dragState, setDragState] = useState<DragState | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const didInitialScrollRef = useRef<string | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  useEffect(() => {
    try {
      sessionStorage.setItem('kith_planner_zoom', zoom);
    } catch {
      // ignore
    }
  }, [zoom]);

  // Re-anchor cleanly when switching to a different project
  useEffect(() => {
    setAnchorUtcMs(computeInitialAnchor(project));
    setMemberFilter('ALL');
    didInitialScrollRef.current = null;
  }, [project.id]);

  const showFeedback = useCallback((type: 'success' | 'error', message: string) => {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setFeedback({ type, message });
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const config = ZOOM_CONFIG[zoom];
  const pxPerDay = config.pxPerDay;

  // Timeline visible start & end UTC timestamps
  const { timelineStartMs, timelineEndMs, totalDays } = useMemo(() => {
    let start = addDays(anchorUtcMs, -config.beforeDays);
    let end = addDays(anchorUtcMs, config.afterDays);

    if (zoom === 'week') {
      start = snapToMonday(start);
      const rawDays = diffDays(end, start);
      const fullWeeks = Math.ceil(rawDays / 7);
      end = addDays(start, fullWeeks * 7);
    } else if (zoom === 'month') {
      start = snapToMonthStart(start);
      const endDt = new Date(end);
      end = Date.UTC(endDt.getUTCFullYear(), endDt.getUTCMonth() + 1, 1);
    }

    return {
      timelineStartMs: start,
      timelineEndMs: end,
      totalDays: Math.max(1, diffDays(end, start)),
    };
  }, [anchorUtcMs, config.beforeDays, config.afterDays, zoom]);

  const totalTimelineWidth = totalDays * pxPerDay;

  // Scroll helper to center a specific UTC date inside the horizontal scroll container
  const scrollToDate = useCallback(
    (targetUtcMs: number, behavior: ScrollBehavior = 'smooth') => {
      const el = scrollContainerRef.current;
      if (!el) return;
      const offsetDays = diffDays(targetUtcMs, timelineStartMs);
      const targetPx = offsetDays * pxPerDay;
      const stickyLeftWidth = window.innerWidth < 640 ? 150 : compact ? 185 : 220;
      const visibleTimelineWidth = Math.max(200, el.clientWidth - stickyLeftWidth);
      const desiredScrollLeft = Math.max(0, targetPx - visibleTimelineWidth * 0.35);
      el.scrollTo({ left: desiredScrollLeft, behavior });
    },
    [timelineStartMs, pxPerDay, compact]
  );

  // Initial scroll to bring active tasks / anchor into view once per project + zoom
  useEffect(() => {
    const key = `${project.id}-${zoom}`;
    if (didInitialScrollRef.current === key) return;
    didInitialScrollRef.current = key;

    const tasks = project.tasks || [];
    const activeStarts = tasks
      .filter((t) => t.status !== 'Completed')
      .map((t) => parseISODate(t.startDate) ?? parseISODate(t.dueDate))
      .filter((ms): ms is number => ms !== null);
    const allStarts = tasks
      .map((t) => parseISODate(t.startDate) ?? parseISODate(t.dueDate))
      .filter((ms): ms is number => ms !== null);

    const focusMs =
      activeStarts.length > 0
        ? Math.min(...activeStarts)
        : allStarts.length > 0
        ? Math.min(...allStarts)
        : todayUtcMs;

    // Slight delay so layout width is measured
    const timer = window.setTimeout(() => {
      scrollToDate(addDays(focusMs, zoom === 'day' ? -3 : zoom === 'week' ? -7 : -20), 'auto');
    }, 30);
    return () => window.clearTimeout(timer);
  }, [project.id, project.tasks, zoom, todayUtcMs, scrollToDate]);

  // Header structures for each zoom level
  const headerSegments = useMemo(() => {
    // Top tier: Months (for day & week) or Years (for month)
    const topTier: { key: string; label: string; widthPx: number }[] = [];
    // Bottom tier: Days (day), Weeks (week), Months (month)
    const bottomTier: {
      key: string;
      primary: string;
      secondary?: string;
      widthPx: number;
      isWeekend?: boolean;
      isToday?: boolean;
      utcMs: number;
    }[] = [];

    if (zoom === 'day') {
      let curMonthKey = '';
      let curMonthDays = 0;
      let curMonthLabel = '';

      for (let i = 0; i < totalDays; i++) {
        const dayMs = addDays(timelineStartMs, i);
        const dt = new Date(dayMs);
        const mKey = `${dt.getUTCFullYear()}-${dt.getUTCMonth()}`;
        if (mKey !== curMonthKey) {
          if (curMonthDays > 0) {
            topTier.push({
              key: curMonthKey,
              label: curMonthLabel,
              widthPx: curMonthDays * pxPerDay,
            });
          }
          curMonthKey = mKey;
          curMonthLabel = formatMonthYear(dayMs);
          curMonthDays = 1;
        } else {
          curMonthDays++;
        }

        const dow = dt.getUTCDay();
        bottomTier.push({
          key: `d-${i}`,
          primary: String(dt.getUTCDate()),
          secondary: formatWeekdayShort(dayMs),
          widthPx: pxPerDay,
          isWeekend: dow === 0 || dow === 6,
          isToday: dayMs === todayUtcMs,
          utcMs: dayMs,
        });
      }
      if (curMonthDays > 0) {
        topTier.push({
          key: curMonthKey,
          label: curMonthLabel,
          widthPx: curMonthDays * pxPerDay,
        });
      }
    } else if (zoom === 'week') {
      // Top tier: Months proportional to exact days
      let curMonthKey = '';
      let curMonthDays = 0;
      let curMonthLabel = '';

      for (let i = 0; i < totalDays; i++) {
        const dayMs = addDays(timelineStartMs, i);
        const dt = new Date(dayMs);
        const mKey = `${dt.getUTCFullYear()}-${dt.getUTCMonth()}`;
        if (mKey !== curMonthKey) {
          if (curMonthDays > 0) {
            topTier.push({
              key: curMonthKey,
              label: curMonthLabel,
              widthPx: curMonthDays * pxPerDay,
            });
          }
          curMonthKey = mKey;
          curMonthLabel = formatMonthYear(dayMs);
          curMonthDays = 1;
        } else {
          curMonthDays++;
        }
      }
      if (curMonthDays > 0) {
        topTier.push({
          key: curMonthKey,
          label: curMonthLabel,
          widthPx: curMonthDays * pxPerDay,
        });
      }

      // Bottom tier: 7-day week blocks
      for (let i = 0; i < totalDays; i += 7) {
        const wkStart = addDays(timelineStartMs, i);
        const daysInBlock = Math.min(7, totalDays - i);
        const wkEnd = addDays(wkStart, daysInBlock - 1);
        const containsToday = todayUtcMs >= wkStart && todayUtcMs <= wkEnd;
        const startDt = new Date(wkStart);
        const endDt = new Date(wkEnd);
        const label =
          startDt.getUTCMonth() === endDt.getUTCMonth()
            ? `${formatMonthShort(wkStart)} ${startDt.getUTCDate()}–${endDt.getUTCDate()}`
            : `${formatShortDate(wkStart)} – ${formatShortDate(wkEnd)}`;

        bottomTier.push({
          key: `w-${i}`,
          primary: label,
          widthPx: daysInBlock * pxPerDay,
          isToday: containsToday,
          utcMs: wkStart,
        });
      }
    } else {
      // Month zoom: Top tier = Years, Bottom tier = Months
      let curYear = -1;
      let curYearDays = 0;

      let cursor = timelineStartMs;
      while (cursor < timelineEndMs) {
        const dt = new Date(cursor);
        const y = dt.getUTCFullYear();
        const m = dt.getUTCMonth();
        const nextMonth = Date.UTC(y, m + 1, 1);
        const clampedEnd = Math.min(nextMonth, timelineEndMs);
        const daysInThisMonth = Math.max(1, diffDays(clampedEnd, cursor));

        if (y !== curYear) {
          if (curYearDays > 0) {
            topTier.push({
              key: `y-${curYear}`,
              label: String(curYear),
              widthPx: curYearDays * pxPerDay,
            });
          }
          curYear = y;
          curYearDays = daysInThisMonth;
        } else {
          curYearDays += daysInThisMonth;
        }

        const containsToday = todayUtcMs >= cursor && todayUtcMs < clampedEnd;
        bottomTier.push({
          key: `m-${y}-${m}`,
          primary: formatMonthShort(cursor),
          secondary: String(y),
          widthPx: daysInThisMonth * pxPerDay,
          isToday: containsToday,
          utcMs: cursor,
        });

        cursor = clampedEnd;
      }

      if (curYearDays > 0) {
        topTier.push({
          key: `y-${curYear}`,
          label: String(curYear),
          widthPx: curYearDays * pxPerDay,
        });
      }
    }

    return { topTier, bottomTier };
  }, [zoom, timelineStartMs, timelineEndMs, totalDays, pxPerDay, todayUtcMs]);

  // Build real resource rows from project.teamMembers + any task assignees + Unassigned
  const { resourceRows, unscheduledTasks, allFilterableMembers } = useMemo(() => {
    const tasks = project.tasks || [];
    const ownerId = project.ownerPersonId || 'me';

    const filteredTasks = tasks.filter((t) => {
      if (hideCompleted && t.status === 'Completed') return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      return true;
    });

    const resolvePersonMeta = (pid: string) => {
      if (pid === 'me') {
        return {
          name: `You (${userProfile.fullName})`,
          photo: userProfile.photo,
          subtitle: userProfile.currentRole || userProfile.profession,
        };
      }
      const p = people.find((person) => person.id === pid);
      if (p) {
        return {
          name: p.fullName,
          photo: p.photo,
          subtitle: p.jobTitle || p.profession,
        };
      }
      return {
        name: pid,
        photo: undefined,
        subtitle: undefined,
      };
    };

    // Map team members preserving original order
    const memberMap = new Map<string, ResourceRow>();
    (project.teamMembers || []).forEach((tm) => {
      if (!memberMap.has(tm.personId)) {
        const meta = resolvePersonMeta(tm.personId);
        memberMap.set(tm.personId, {
          id: tm.personId,
          name: meta.name,
          role: tm.role || 'Team member',
          subtitle: meta.subtitle,
          photo: meta.photo,
          isOwner: tm.personId === ownerId,
          tasks: [],
        });
      }
    });

    // Ensure tasks assigned to someone not currently in teamMembers are not lost
    tasks.forEach((t) => {
      if (t.assignedPersonId && !memberMap.has(t.assignedPersonId)) {
        const meta = resolvePersonMeta(t.assignedPersonId);
        memberMap.set(t.assignedPersonId, {
          id: t.assignedPersonId,
          name: meta.name,
          role: 'Assignee',
          subtitle: meta.subtitle,
          photo: meta.photo,
          isOwner: t.assignedPersonId === ownerId,
          tasks: [],
        });
      }
    });

    const unassignedTasks: ProjectTask[] = [];
    const noDateTasks: ProjectTask[] = [];

    filteredTasks.forEach((t) => {
      const hasAnyDate = parseISODate(t.startDate) !== null || parseISODate(t.dueDate) !== null;
      if (!hasAnyDate) {
        if (
          memberFilter === 'ALL' ||
          (memberFilter === '__unassigned__' && !t.assignedPersonId) ||
          t.assignedPersonId === memberFilter
        ) {
          noDateTasks.push(t);
        }
        return;
      }

      if (!t.assignedPersonId) {
        unassignedTasks.push(t);
      } else {
        const row = memberMap.get(t.assignedPersonId);
        if (row) row.tasks.push(t);
      }
    });

    const memberOptions = Array.from(memberMap.values()).map((r) => ({
      id: r.id,
      name: r.name,
    }));

    const hasAnyUnassignedInProject = tasks.some((t) => !t.assignedPersonId);
    if (hasAnyUnassignedInProject) {
      memberOptions.push({ id: '__unassigned__', name: 'Unassigned' });
    }

    let rows = Array.from(memberMap.values());
    if (unassignedTasks.length > 0 || (memberFilter === '__unassigned__' && hasAnyUnassignedInProject)) {
      rows.push({
        id: '__unassigned__',
        name: 'Unassigned',
        role: 'Needs owner',
        isUnassigned: true,
        tasks: unassignedTasks,
      });
    }

    if (memberFilter !== 'ALL') {
      rows = rows.filter((r) => r.id === memberFilter);
    }

    return {
      resourceRows: rows,
      unscheduledTasks: noDateTasks,
      allFilterableMembers: memberOptions,
    };
  }, [project, people, userProfile, hideCompleted, statusFilter, memberFilter]);

  // Compute preview dates for a task currently being dragged/resized
  const getEffectiveTaskDates = useCallback(
    (task: ProjectTask): { startMs: number | null; dueMs: number | null; isDragging: boolean } => {
      if (dragState && dragState.task.id === task.id && dragState.hasMoved) {
        const { mode, initialStartMs, initialDueMs, deltaDays } = dragState;
        if (mode === 'move') {
          return {
            startMs: initialStartMs !== null ? addDays(initialStartMs, deltaDays) : null,
            dueMs: initialDueMs !== null ? addDays(initialDueMs, deltaDays) : null,
            isDragging: true,
          };
        }
        if (mode === 'resize-start' && initialStartMs !== null && initialDueMs !== null) {
          const nextStart = Math.min(initialDueMs, addDays(initialStartMs, deltaDays));
          return { startMs: nextStart, dueMs: initialDueMs, isDragging: true };
        }
        if (mode === 'resize-end' && initialStartMs !== null && initialDueMs !== null) {
          const nextDue = Math.max(initialStartMs, addDays(initialDueMs, deltaDays));
          return { startMs: initialStartMs, dueMs: nextDue, isDragging: true };
        }
      }
      return {
        startMs: parseISODate(task.startDate),
        dueMs: parseISODate(task.dueDate),
        isDragging: false,
      };
    },
    [dragState]
  );

  // Compute positioned task bars & overlapping lane assignments per row
  const rowLayouts = useMemo(() => {
    return resourceRows.map((row) => {
      const items: Omit<PositionedTask, 'lane'>[] = [];

      row.tasks.forEach((task) => {
        const { startMs, dueMs } = getEffectiveTaskDates(task);
        if (startMs === null && dueMs === null) return;

        if (startMs !== null && dueMs !== null) {
          const safeStart = Math.min(startMs, dueMs);
          const safeEnd = Math.max(startMs, dueMs);
          const durationDays = Math.max(1, diffDays(safeEnd, safeStart) + 1);
          const leftPx = diffDays(safeStart, timelineStartMs) * pxPerDay;
          const widthPx = Math.max(24, durationDays * pxPerDay - 4);
          items.push({
            task,
            kind: 'range',
            startMs: safeStart,
            endMs: safeEnd,
            leftPx: leftPx + 2,
            widthPx,
          });
        } else if (dueMs !== null) {
          // Deadline-only task: render as a compact date marker anchored on dueDate
          const leftPx = diffDays(dueMs, timelineStartMs) * pxPerDay;
          const widthPx = Math.max(128, pxPerDay);
          items.push({
            task,
            kind: 'due-only',
            startMs: dueMs,
            endMs: dueMs,
            leftPx: leftPx + 2,
            widthPx,
          });
        } else if (startMs !== null) {
          // Start-date-only task: render as a compact start marker anchored on startDate
          const leftPx = diffDays(startMs, timelineStartMs) * pxPerDay;
          const widthPx = Math.max(128, pxPerDay);
          items.push({
            task,
            kind: 'start-only',
            startMs,
            endMs: startMs,
            leftPx: leftPx + 2,
            widthPx,
          });
        }
      });

      // Sort by leftPx ascending, then wider bars first for cleaner stacking
      items.sort((a, b) => a.leftPx - b.leftPx || b.widthPx - a.widthPx);

      // Greedy pixel-space interval lane packing so overlapping bars/markers never obscure one another
      const laneEndPx: number[] = [];
      const positioned: PositionedTask[] = items.map((item) => {
        let assignedLane = -1;
        for (let l = 0; l < laneEndPx.length; l++) {
          if (item.leftPx >= laneEndPx[l] + 6) {
            assignedLane = l;
            laneEndPx[l] = item.leftPx + item.widthPx;
            break;
          }
        }
        if (assignedLane === -1) {
          assignedLane = laneEndPx.length;
          laneEndPx.push(item.leftPx + item.widthPx);
        }
        return { ...item, lane: assignedLane };
      });

      const laneCount = Math.max(1, laneEndPx.length);
      const rowHeight = Math.max(
        MIN_ROW_HEIGHT,
        ROW_PADDING_Y * 2 + laneCount * LANE_HEIGHT + (laneCount - 1) * LANE_GAP
      );

      return {
        row,
        positioned,
        laneCount,
        rowHeight,
      };
    });
  }, [resourceRows, getEffectiveTaskDates, timelineStartMs, pxPerDay]);

  // Global pointer tracking for smooth drag-to-reschedule and edge resizing
  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.startClientX;
      const moved = dragState.hasMoved || Math.abs(dx) >= 5;
      const deltaDays = Math.round(dx / pxPerDay);
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              hasMoved: moved,
              deltaDays,
            }
          : null
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDragState(null);
      }
    };

    const handlePointerUp = () => {
      const current = dragState;
      setDragState(null);

      if (!current.hasMoved) {
        // Click interaction -> open existing task edit interface
        onEditTask(current.task);
        return;
      }

      if (current.deltaDays === 0) {
        return;
      }

      const { mode, initialStartMs, initialDueMs, deltaDays, task } = current;
      let nextStartMs = initialStartMs;
      let nextDueMs = initialDueMs;

      if (mode === 'move') {
        if (nextStartMs !== null) nextStartMs = addDays(nextStartMs, deltaDays);
        if (nextDueMs !== null) nextDueMs = addDays(nextDueMs, deltaDays);
      } else if (mode === 'resize-start' && nextStartMs !== null && nextDueMs !== null) {
        nextStartMs = Math.min(nextDueMs, addDays(nextStartMs, deltaDays));
      } else if (mode === 'resize-end' && nextStartMs !== null && nextDueMs !== null) {
        nextDueMs = Math.max(nextStartMs, addDays(nextDueMs, deltaDays));
      }

      // Validate range before persisting
      if (nextStartMs !== null && nextDueMs !== null && nextStartMs > nextDueMs) {
        showFeedback('error', 'Invalid date range: start date cannot be after due date.');
        return;
      }

      const updates: Partial<ProjectTask> = {};
      if (nextStartMs !== null) updates.startDate = formatISODate(nextStartMs);
      if (nextDueMs !== null) updates.dueDate = formatISODate(nextDueMs);

      try {
        const persisted = onUpdateTask(project.id, task.id, updates);
        if (!persisted) {
          showFeedback('error', `Could not save schedule update for "${task.title}". Reverted.`);
        } else {
          const summary =
            updates.startDate && updates.dueDate
              ? `${formatShortDate(nextStartMs!)} – ${formatShortDate(nextDueMs!)}`
              : updates.dueDate
              ? `Due ${formatShortDate(nextDueMs!)}`
              : `Starts ${formatShortDate(nextStartMs!)}`;
          showFeedback('success', `Saved "${task.title}" (${summary})`);
        }
      } catch {
        showFeedback('error', `Failed to persist schedule change for "${task.title}". Reverted.`);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dragState, pxPerDay, onEditTask, onUpdateTask, project.id, showFeedback]);

  const startBarInteraction = (
    e: React.PointerEvent,
    task: ProjectTask,
    mode: 'move' | 'resize-start' | 'resize-end'
  ) => {
    lastPointerTypeRef.current = e.pointerType || 'mouse';
    // On touch devices, let tapping open the edit modal cleanly without fighting horizontal scroll
    if (e.pointerType === 'touch') {
      return;
    }
    if (e.button !== 0) return;
    e.stopPropagation();

    const startMs = parseISODate(task.startDate);
    const dueMs = parseISODate(task.dueDate);
    if (startMs === null && dueMs === null) return;

    setDragState({
      task,
      mode,
      startClientX: e.clientX,
      initialStartMs: startMs,
      initialDueMs: dueMs,
      deltaDays: 0,
      hasMoved: false,
    });
  };

  // Current date line position
  const todayOffsetDays = diffDays(todayUtcMs, timelineStartMs);
  const showTodayLine = todayOffsetDays >= 0 && todayOffsetDays <= totalDays;
  const todayLeftPx = todayOffsetDays * pxPerDay + pxPerDay * 0.5;

  // Navigation handlers
  const handlePrev = () => {
    setAnchorUtcMs((prev) => addDays(prev, -config.stepDays));
  };

  const handleNext = () => {
    setAnchorUtcMs((prev) => addDays(prev, config.stepDays));
  };

  const handleJumpToday = () => {
    setAnchorUtcMs(todayUtcMs);
    window.setTimeout(() => scrollToDate(todayUtcMs, 'smooth'), 40);
  };

  const handleFitTasks = () => {
    const target = computeInitialAnchor(project);
    setAnchorUtcMs(target);
    window.setTimeout(() => scrollToDate(target, 'smooth'), 40);
  };

  const renderStatusIcon = (status: TaskStatus) => {
    if (status === 'Completed') return <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />;
    if (status === 'Blocked') return <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-400" />;
    if (status === 'In Progress') return <Clock className="w-3.5 h-3.5 shrink-0 opacity-80" />;
    return <Circle className="w-3.5 h-3.5 shrink-0 opacity-65" />;
  };

  const visibleRangeLabel = `${formatShortDate(timelineStartMs)} – ${formatShortDate(
    addDays(timelineEndMs, -1)
  )}, ${new Date(addDays(timelineEndMs, -1)).getUTCFullYear()}`;

  const leftColClass = compact
    ? 'w-[148px] sm:w-[185px]'
    : 'w-[148px] sm:w-[205px] md:w-[230px]';

  const hasNoMembersAndNoTasks =
    (project.teamMembers || []).length === 0 && (project.tasks || []).length === 0;

  return (
    <div className="space-y-3 select-none">
      {/* Compact Planner Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-2.5 sm:p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/80 dark:border-neutral-700/80 text-xs">
        {/* Left: Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {allProjects && allProjects.length > 1 && onSelectProject && (
            <select
              aria-label="Select project"
              value={project.id}
              onChange={(e) => onSelectProject(e.target.value)}
              className="px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs font-semibold text-neutral-800 dark:text-neutral-200 max-w-[165px] truncate"
            >
              {allProjects
                .filter((p) => !p.isArchived)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          )}

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-neutral-400 hidden sm:block" />
            <select
              aria-label="Filter by team member"
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="px-2 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-700 dark:text-neutral-300"
            >
              <option value="ALL">All Members</option>
              {allFilterableMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Filter by task status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs text-neutral-700 dark:text-neutral-300"
          >
            <option value="ALL">All Statuses</option>
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Blocked">Blocked</option>
            <option value="Completed">Completed</option>
          </select>

          <button
            type="button"
            onClick={() => setHideCompleted((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              hideCompleted
                ? 'bg-[#244B3B] text-white border-transparent dark:bg-[#A9D1B4] dark:text-[#151916]'
                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
            title={hideCompleted ? 'Show completed tasks' : 'Hide completed tasks'}
          >
            {hideCompleted ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">
              {hideCompleted ? 'Completed Hidden' : 'Hide Completed'}
            </span>
          </button>
        </div>

        {/* Right: Zoom & Date Navigation */}
        <div className="flex items-center gap-2 flex-wrap justify-between lg:justify-end">
          {/* Zoom Segmented Control */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-neutral-200/70 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700">
            {(['day', 'week', 'month'] as ZoomLevel[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setZoom(level)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                  zoom === level
                    ? 'bg-white dark:bg-neutral-700 text-[#202723] dark:text-white shadow-2xs'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                {ZOOM_CONFIG[level].label}
              </button>
            ))}
          </div>

          {/* Date Stepper & Today */}
          <div className="inline-flex items-center rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 overflow-hidden">
            <button
              type="button"
              onClick={handlePrev}
              className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              title="Previous period"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-2.5 py-1 text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 border-x border-neutral-200 dark:border-neutral-700 transition-colors cursor-pointer"
              title="Jump to today"
            >
              Today
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              title="Next period"
              aria-label="Next period"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleFitTasks}
            className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            title="Center timeline on project tasks"
            aria-label="Center timeline on project tasks"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>

          {onAddTask && (
            <button
              type="button"
              onClick={onAddTask}
              className="px-2.5 py-1.5 bg-[#244B3B] hover:bg-[#1B3A2E] dark:bg-[#A9D1B4] dark:hover:bg-[#93C4A1] text-white dark:text-[#151916] rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle status / range helper strip */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 px-0.5 flex-wrap">
        <div className="flex items-center gap-2 font-mono">
          <Calendar className="w-3.5 h-3.5 text-[#527563] dark:text-[#A9D1B4]" />
          <span>{visibleRangeLabel}</span>
          <span className="hidden md:inline text-neutral-400">
            · Click any bar to edit · Drag bar or edges to reschedule
          </span>
        </div>

        {/* Status Legend */}
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1">
            <Circle className="w-2.5 h-2.5 opacity-65" /> Not Started
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-2.5 h-2.5 text-[#46729E] dark:text-[#7EAAD4]" /> In Progress
          </span>
          <span className="flex items-center gap-1">
            <AlertTriangle className="w-2.5 h-2.5 text-red-500" /> Blocked
          </span>
          <span className="flex items-center gap-1">
            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500" /> Completed
          </span>
        </div>
      </div>

      {/* Transient Save / Error Feedback Banner */}
      {feedback && (
        <div
          className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <Check className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Main Split Resource Timeline Grid */}
      {hasNoMembersAndNoTasks ? (
        <div className="p-10 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-800/20 text-center space-y-2">
          <Users className="w-6 h-6 mx-auto text-neutral-400" />
          <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            No team members or tasks in {project.name} yet
          </div>
          <p className="text-[11px] text-neutral-500 max-w-sm mx-auto">
            Assign collaborators in the Team tab or add scheduled tasks to plan work across the
            resource timeline.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-neutral-900 overflow-hidden shadow-2xs">
          <div
            ref={scrollContainerRef}
            className="overflow-x-auto relative"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            <div className="w-max min-w-full">
              {/* HEADER ROW */}
              <div className="flex border-b border-neutral-200 dark:border-neutral-700/80 bg-[#FAF9F6] dark:bg-[#1B211D]">
                {/* Top-left Sticky Corner Cell */}
                <div
                  className={`sticky left-0 z-30 shrink-0 ${leftColClass} px-3 py-2.5 border-r border-neutral-200 dark:border-neutral-700/80 bg-[#FAF9F6] dark:bg-[#1B211D] flex flex-col justify-end shadow-[2px_0_6px_-2px_rgba(0,0,0,0.06)]`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Team / Resources
                  </div>
                  <div className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300 mt-0.5">
                    {resourceRows.length} {resourceRows.length === 1 ? 'row' : 'rows'}
                  </div>
                </div>

                {/* Right Date Header Track */}
                <div style={{ width: `${totalTimelineWidth}px` }} className="shrink-0 relative">
                  {/* Top Tier: Months or Years */}
                  <div className="flex border-b border-neutral-200/70 dark:border-neutral-700/70">
                    {headerSegments.topTier.map((seg) => (
                      <div
                        key={seg.key}
                        style={{ width: `${seg.widthPx}px` }}
                        className="shrink-0 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 border-r border-neutral-200/70 dark:border-neutral-700/70 truncate"
                      >
                        {seg.label}
                      </div>
                    ))}
                  </div>

                  {/* Bottom Tier: Days / Weeks / Months */}
                  <div className="flex">
                    {headerSegments.bottomTier.map((cell) => (
                      <div
                        key={cell.key}
                        style={{ width: `${cell.widthPx}px` }}
                        className={`shrink-0 py-1.5 text-center border-r border-neutral-200/60 dark:border-neutral-800/80 flex flex-col items-center justify-center ${
                          cell.isToday
                            ? 'bg-[#E6EEE7] dark:bg-[#2A3A30] text-[#244B3B] dark:text-[#A9D1B4]'
                            : cell.isWeekend
                            ? 'bg-neutral-100/70 dark:bg-neutral-800/40 text-neutral-400'
                            : 'text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {zoom === 'day' ? (
                          <>
                            <span className="text-[9px] uppercase tracking-wider opacity-75 leading-none">
                              {cell.secondary}
                            </span>
                            <span
                              className={`text-[11px] font-mono mt-0.5 leading-none ${
                                cell.isToday ? 'font-bold' : 'font-medium'
                              }`}
                            >
                              {cell.primary}
                            </span>
                          </>
                        ) : (
                          <span
                            className={`text-[11px] font-mono px-1 truncate max-w-full ${
                              cell.isToday ? 'font-bold' : 'font-medium'
                            }`}
                          >
                            {cell.primary}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Today badge pin in header */}
                  {showTodayLine && (
                    <div
                      style={{ left: `${todayLeftPx}px` }}
                      className="absolute bottom-0 -translate-x-1/2 pointer-events-none z-20"
                    >
                      <div className="w-2 h-2 rounded-full bg-[#244B3B] dark:bg-[#A9D1B4] ring-2 ring-white dark:ring-neutral-900" />
                    </div>
                  )}
                </div>
              </div>

              {/* RESOURCE ROWS BODY */}
              <div className="relative">
                {rowLayouts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-neutral-400">
                    No matching team members for the active filter.
                  </div>
                ) : (
                  rowLayouts.map(({ row, positioned, rowHeight }) => {
                    const activeCount = row.tasks.filter((t) => t.status !== 'Completed').length;

                    return (
                      <div
                        key={row.id}
                        style={{ minHeight: `${rowHeight}px` }}
                        className="flex items-stretch border-b last:border-b-0 border-neutral-200/80 dark:border-neutral-800 group/row"
                      >
                        {/* Left Sticky Person Cell */}
                        <div
                          className={`sticky left-0 z-20 shrink-0 ${leftColClass} px-3 py-2.5 border-r border-neutral-200 dark:border-neutral-700/80 flex items-center gap-2.5 shadow-[2px_0_6px_-2px_rgba(0,0,0,0.05)] ${
                            row.isUnassigned
                              ? 'bg-[#FAF9F6] dark:bg-[#1B211D]'
                              : 'bg-white dark:bg-neutral-900'
                          }`}
                        >
                          {/* Avatar */}
                          {row.isUnassigned ? (
                            <div className="w-8 h-8 rounded-full bg-neutral-200/80 dark:bg-neutral-800 border border-dashed border-neutral-400 dark:border-neutral-600 flex items-center justify-center shrink-0 text-neutral-500">
                              <Users className="w-3.5 h-3.5" />
                            </div>
                          ) : row.photo ? (
                            <img
                              src={row.photo}
                              alt={row.name}
                              className="w-8 h-8 rounded-full object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[#E6EEE7] dark:bg-[#2A3A30] text-[#244B3B] dark:text-[#A9D1B4] border border-[#C8DBC9] dark:border-[#3A5243] flex items-center justify-center text-[11px] font-bold shrink-0">
                              {getInitials(row.name)}
                            </div>
                          )}

                          {/* Name, Role, Compact Task Count */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate"
                                title={row.name}
                              >
                                {row.name}
                              </span>
                              {row.isOwner && (
                                <Crown
                                  className="w-3 h-3 text-amber-500 shrink-0"
                                  aria-label="Project Owner"
                                />
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-neutral-500 dark:text-neutral-400">
                              <span className="truncate">{row.role}</span>
                              <span className="text-neutral-300 dark:text-neutral-600">·</span>
                              <span className="font-mono shrink-0">
                                {row.tasks.length === 0
                                  ? '0'
                                  : activeCount > 0
                                  ? `${activeCount} open`
                                  : `${row.tasks.length} done`}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right Timeline Track */}
                        <div
                          style={{ width: `${totalTimelineWidth}px`, height: `${rowHeight}px` }}
                          className="shrink-0 relative bg-white dark:bg-neutral-900 overflow-hidden"
                        >
                          {/* Subtle Vertical Grid Lines */}
                          <div className="absolute inset-0 flex pointer-events-none">
                            {headerSegments.bottomTier.map((cell) => (
                              <div
                                key={cell.key}
                                style={{ width: `${cell.widthPx}px` }}
                                className={`shrink-0 h-full border-r border-neutral-100 dark:border-neutral-800/80 ${
                                  cell.isWeekend
                                    ? 'bg-neutral-50/80 dark:bg-neutral-800/25'
                                    : cell.isToday && zoom === 'day'
                                    ? 'bg-[#E6EEE7]/35 dark:bg-[#2A3A30]/25'
                                    : ''
                                }`}
                              />
                            ))}
                          </div>

                          {/* Current Date Vertical Line */}
                          {showTodayLine && (
                            <div
                              style={{ left: `${todayLeftPx}px` }}
                              className="absolute top-0 bottom-0 w-0.5 bg-[#244B3B]/70 dark:bg-[#A9D1B4]/70 pointer-events-none z-10"
                            />
                          )}

                          {/* Task Bars */}
                          {positioned.map((item) => {
                            const { task, kind, leftPx, widthPx, lane, startMs, endMs } = item;
                            const palette = getStableTaskStyle(task.id);
                            const isCompleted = task.status === 'Completed';
                            const isBlocked = task.status === 'Blocked';
                            const isNotStarted = task.status === 'Not Started';
                            const isDraggingThis =
                              dragState?.task.id === task.id && dragState.hasMoved;
                            const topPx = ROW_PADDING_Y + lane * (LANE_HEIGHT + LANE_GAP);
                            const subtasks = task.subtasks || [];
                            const completedSubs = subtasks.filter((s) => s.completed).length;

                            const tooltipText = [
                              task.title,
                              kind === 'range'
                                ? `${formatShortDate(startMs)} – ${formatShortDate(endMs)}`
                                : kind === 'due-only'
                                ? `Deadline: ${formatShortDate(endMs)}`
                                : `Starts: ${formatShortDate(startMs)}`,
                              `Status: ${task.status} · Priority: ${task.priority}`,
                              subtasks.length > 0
                                ? `Subtasks: ${completedSubs}/${subtasks.length}`
                                : null,
                            ]
                              .filter(Boolean)
                              .join('\n');

                            const isCompactWidth = widthPx < 85;
                            const showSubtaskChip = widthPx >= 175 && subtasks.length > 0;
                            const showStatusBadge = widthPx >= 210 && (isBlocked || isCompleted);

                            return (
                              <div
                                key={task.id}
                                role="button"
                                tabIndex={0}
                                title={tooltipText}
                                onPointerDown={(e) => startBarInteraction(e, task, 'move')}
                                onClick={(e) => {
                                  // Touch taps and keyboard-triggered clicks open the edit modal directly
                                  if (e.detail === 0 || lastPointerTypeRef.current === 'touch') {
                                    onEditTask(task);
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    onEditTask(task);
                                  }
                                }}
                                onMouseEnter={() => setHoveredTaskId(task.id)}
                                onMouseLeave={() =>
                                  setHoveredTaskId((prev) => (prev === task.id ? null : prev))
                                }
                                style={{
                                  left: `${leftPx}px`,
                                  top: `${topPx}px`,
                                  width: `${widthPx}px`,
                                  height: `${LANE_HEIGHT}px`,
                                }}
                                className={`group/bar absolute rounded-lg border transition-shadow flex items-center overflow-visible ${
                                  palette.bar
                                } ${isNotStarted ? 'border-dashed' : 'border-solid'} ${
                                  isCompleted ? 'opacity-70' : ''
                                } ${
                                  isDraggingThis
                                    ? 'z-30 shadow-lg ring-2 ring-[#244B3B] dark:ring-[#A9D1B4] cursor-grabbing'
                                    : hoveredTaskId === task.id
                                    ? 'z-20 shadow-sm cursor-grab'
                                    : 'z-10 cursor-grab'
                                }`}
                              >
                                {/* Left Accent Strip */}
                                <div
                                  className={`w-1.5 h-full rounded-l-[7px] shrink-0 ${
                                    isBlocked
                                      ? 'bg-red-500 dark:bg-red-400'
                                      : isCompleted
                                      ? 'bg-emerald-600 dark:bg-emerald-400'
                                      : palette.accent
                                  }`}
                                />

                                {/* Left Edge Resize Handle (range tasks only) */}
                                {kind === 'range' && (
                                  <div
                                    onPointerDown={(e) =>
                                      startBarInteraction(e, task, 'resize-start')
                                    }
                                    title="Drag to adjust start date"
                                    className="absolute -left-1 top-0 bottom-0 w-2.5 cursor-ew-resize z-20 flex items-center justify-center opacity-0 group-hover/bar:opacity-100 transition-opacity"
                                  >
                                    <div className="w-1 h-4 rounded-full bg-current opacity-50" />
                                  </div>
                                )}

                                {/* Bar Inner Content */}
                                <div className="flex items-center gap-1.5 px-2 min-w-0 flex-1 overflow-hidden">
                                  {kind === 'due-only' ? (
                                    <Flag className="w-3 h-3 shrink-0 text-amber-600 dark:text-amber-400" />
                                  ) : kind === 'start-only' ? (
                                    <Play className="w-3 h-3 shrink-0 opacity-75" />
                                  ) : (
                                    renderStatusIcon(task.status)
                                  )}

                                  {!isCompactWidth ? (
                                    <span
                                      className={`text-[11px] font-semibold truncate ${
                                        isCompleted ? 'line-through' : ''
                                      }`}
                                    >
                                      {task.title}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-semibold truncate">
                                      {task.title}
                                    </span>
                                  )}

                                  {/* Priority Urgency Dot */}
                                  {(task.priority === 'Urgent' || task.priority === 'High') &&
                                    !isCompleted &&
                                    widthPx >= 64 && (
                                      <span
                                        title={`${task.priority} priority`}
                                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                          task.priority === 'Urgent'
                                            ? 'bg-red-500'
                                            : 'bg-amber-500'
                                        }`}
                                      />
                                    )}

                                  {showSubtaskChip && (
                                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 shrink-0">
                                      {completedSubs}/{subtasks.length}
                                    </span>
                                  )}

                                  {showStatusBadge && (
                                    <span
                                      className={`text-[9px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                        isBlocked
                                          ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      }`}
                                    >
                                      {isBlocked ? 'Blocked' : 'Done'}
                                    </span>
                                  )}
                                </div>

                                {/* Right Edge Resize Handle (range tasks only) */}
                                {kind === 'range' && (
                                  <div
                                    onPointerDown={(e) =>
                                      startBarInteraction(e, task, 'resize-end')
                                    }
                                    title="Drag to adjust due date"
                                    className="absolute -right-1 top-0 bottom-0 w-2.5 cursor-ew-resize z-20 flex items-center justify-center opacity-0 group-hover/bar:opacity-100 transition-opacity"
                                  >
                                    <div className="w-1 h-4 rounded-full bg-current opacity-50" />
                                  </div>
                                )}

                                {/* Live Drag Date Preview Pill */}
                                {isDraggingThis && (
                                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[10px] font-mono font-semibold whitespace-nowrap shadow-md pointer-events-none z-40">
                                    {kind === 'range'
                                      ? `${formatShortDate(startMs)} → ${formatShortDate(endMs)}`
                                      : kind === 'due-only'
                                      ? `Due ${formatShortDate(endMs)}`
                                      : `Starts ${formatShortDate(startMs)}`}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unscheduled Tasks Tray (tasks missing both startDate and dueDate) */}
      {unscheduledTasks.length > 0 && (
        <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-700/80 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
              <GripVertical className="w-3.5 h-3.5 text-neutral-400" />
              <span>Unscheduled Tasks ({unscheduledTasks.length})</span>
            </span>
            <span className="text-neutral-400">
              Click a task to set start or due dates
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unscheduledTasks.map((t) => {
              const palette = getStableTaskStyle(t.id);
              const assigneeName = !t.assignedPersonId
                ? 'Unassigned'
                : t.assignedPersonId === 'me'
                ? 'You'
                : people.find((p) => p.id === t.assignedPersonId)?.fullName || t.assignedPersonId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onEditTask(t)}
                  className={`px-2.5 py-1.5 rounded-lg border border-dashed text-xs flex items-center gap-1.5 hover:shadow-xs transition-all cursor-pointer ${palette.bar}`}
                >
                  {renderStatusIcon(t.status)}
                  <span className="font-semibold">{t.title}</span>
                  <span className="text-[10px] opacity-75">· {assigneeName}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
