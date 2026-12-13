// src/utils/calendarEventFilters.js
// Pure classification + filtering for calendar events. Kept framework-free
// so the filter semantics can be unit-tested without rendering Calendar.jsx.
//
// An event has three orthogonal attributes:
//   kind    - 'task' | 'milestone' | 'holiday' | 'meeting'  (what it is)
//   closed  - completed/closed/inactive                     (overlay)
//   overdue - open task whose DUE date is before today      (overlay, tasks only)
//
// tasks are emitted as two markers (Start Date / Due Date) sharing the same
// startDate/endDate, so overdue must be judged on the due date, never on the
// marker's own date -- otherwise every past Start marker looks "overdue".

export function parseLocalDate(dateStr) {
  if (!dateStr) return null;
  const cleanStr = String(dateStr).split('T')[0].split(' ')[0];
  const [year, month, day] = cleanStr.split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export function normalizeDateString(raw) {
  if (!raw) return "";
  const cleanStr = String(raw).split('T')[0].split(' ')[0];

  const monthMap = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
  if (/^\d{1,2}-[a-zA-Z]{3}-\d{4}$/.test(cleanStr)) {
    const parts = cleanStr.split('-');
    const m = monthMap[parts[1].toLowerCase()];
    if (m) {
      return `${parts[2]}-${m}-${parts[0].padStart(2, '0')}`;
    }
  }

  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/.test(cleanStr)) {
    const parts = cleanStr.split(/[-/]/);
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }

  return cleanStr;
}

export function getEventDateString(evt) {
  if (!evt) return "";
  const raw = evt.date || evt.dueDate || evt.tentEndDt || evt.tent_end_dt || evt.endDate || evt.end_date || evt.endDt || evt.enddt || evt.actCmpDt || evt.actcmpdt || evt.act_cmp_dt || "";
  return normalizeDateString(raw);
}

// Date the underlying task/milestone is due. For a Start Date marker this is
// its endDate (not its own date); for backend events without endDate, `date`
// already holds the due/end date.
export function getEventDueDateString(evt) {
  if (!evt) return "";
  const raw = evt.endDate || evt.endDt || evt.dueDate || evt.due_date || evt.targetDt || evt.target_dt || evt.date || "";
  return normalizeDateString(raw);
}

export function getEventStatusString(evt) {
  if (!evt) return "";
  let rawStatus = evt.status || evt.taskSts || evt.subStatus || evt.projectStatus || "";
  if (typeof rawStatus === 'object' && rawStatus !== null) {
    rawStatus = rawStatus.statusNm || rawStatus.name || rawStatus.status || "";
  }
  return String(rawStatus).toUpperCase();
}

const COMPLETED_STATUSES = [
  'COMPLETED', 'DONE', 'CLOSE', 'CLOSED', 'COMPLETE', 'FINISHED',
  '100%', 'INACTIVE', 'IN_ACTIVE', 'DEACTIVATED', 'RESOLVED', 'APPROVED', 'CANCELLED', 'ARCHIVED', '4'
];

export function isEventClosed(evt) {
  if (!evt) return false;
  const statusUpper = getEventStatusString(evt);
  const isCompletedStatus = COMPLETED_STATUSES.includes(statusUpper);
  const isCompletedBool = evt.completed === true || evt.closed === true || evt.isClosed === true || evt.progress === 100;
  const isInactiveSts = evt.sts === false || evt.sts === 0 || evt.sts === "0" || evt.sts === "false" || evt.sts === "Inactive";

  return isCompletedStatus || isCompletedBool || isInactiveSts;
}

// Base kind, ignoring the closed/overdue overlays.
export function getEventKind(evt) {
  if (!evt) return 'task';
  const typeLower = (evt.type || "").toLowerCase();

  if (typeLower === 'milestone' || typeLower.includes('milestone') || (evt.id && evt.id.toString().toUpperCase().includes('MILESTONE'))) {
    return 'milestone';
  }

  if (typeLower === 'holiday' || typeLower.includes('holiday')) {
    return 'holiday';
  }

  const isTask = typeLower === 'task' ||
                 typeLower === 'overdue' ||
                 typeLower.includes('task') ||
                 (evt.id && evt.id.toString().toUpperCase().includes('TASK')) ||
                 evt.taskId || evt.taskCd || evt.empTaskId;

  return isTask ? 'task' : 'meeting';
}

export function isEventOverdue(evt) {
  if (!evt || isEventClosed(evt) || getEventKind(evt) !== 'task') return false;

  const typeLower = (evt.type || "").toLowerCase();
  const explicit =
    typeLower === 'overdue' ||
    evt.isOverdue === true || evt.overdue === true ||
    getEventStatusString(evt) === 'OVERDUE' ||
    String(evt.timeStatus || "").toUpperCase() === 'OVERDUE' ||
    String(evt.subStatus || "").toUpperCase() === 'OVERDUE';
  if (explicit) return true;

  const dueDate = parseLocalDate(getEventDueDateString(evt));
  if (!dueDate) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return dueDate < today;
}

// Display type for colours/badges: closed wins, then overdue tasks, else kind.
export function getEventType(evt) {
  if (!evt) return 'task';
  if (isEventClosed(evt)) return 'closed';
  const kind = getEventKind(evt);
  if (kind === 'task' && isEventOverdue(evt)) return 'overdue';
  return kind;
}

// Single filter predicate used by the grid, the day modal and Upcoming-list.
// Categories are disjoint for open items: a normal task is governed by
// filterTasks, an overdue task by filterOverdue. Closed items additionally
// require showCompleted (and, for tasks/milestones, their kind filter).
export function passesCalendarFilters(evt, filters) {
  const { filterTasks, filterMilestones, filterHolidays, filterOverdue, showCompleted } = filters;
  const kind = getEventKind(evt);
  const closed = isEventClosed(evt);

  if (kind === 'holiday') {
    return Boolean(filterHolidays);
  }

  if (kind === 'milestone') {
    if (closed) return Boolean(showCompleted && filterMilestones);
    if (filterMilestones) return true;
    return false;
  }

  if (kind === 'task') {
    if (closed) return Boolean(showCompleted && (filterTasks || filterOverdue));
    if (filterTasks) return true;
    if (isEventOverdue(evt) && filterOverdue) return true;
    return false;
  }

  if (closed && !showCompleted) return false;
  return true;
}

// "Upcoming Tasks": open task/milestone markers whose start date falls within today..today+7
// and pass the active filters.
export function isUpcomingDue(evt, filters, today = new Date()) {
  if (!evt || isEventClosed(evt)) return false;

  const kind = getEventKind(evt);
  if (kind !== 'task' && kind !== 'milestone') return false;
  if (evt.dateBadge === 'Due Date') return false;
  if (!passesCalendarFilters(evt, filters)) return false;

  const rawStart = evt.startDate || evt.startDt || evt.start_date || evt.date || "";
  const startDate = parseLocalDate(normalizeDateString(rawStart));
  if (!startDate) return false;

  const startOfToday = new Date(today);
  startOfToday.setHours(0, 0, 0, 0);
  const lastDay = new Date(startOfToday);
  lastDay.setDate(startOfToday.getDate() + 7);

  return startDate >= startOfToday && startDate <= lastDay;
}
