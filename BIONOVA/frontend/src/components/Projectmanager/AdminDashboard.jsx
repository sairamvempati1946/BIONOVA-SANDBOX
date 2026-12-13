import React, { useState, useEffect, useRef } from "react";
import { 
  Building2, Factory, FolderOpen, Users, 
  ClipboardList, Hourglass, Flag, CheckSquare, 
  FileText, Briefcase, Activity, TrendingUp, AlertCircle,
  ChevronRight, ChevronDown, Search
} from "lucide-react";
import Sidebar from "../Sidebar.jsx"; 
import Header from "../Header.jsx";
import ModuleDashboardsSummary from "../Common/ModuleDashboardsSummary.jsx";
import AccessDenied from "../Common/AccessDenied.jsx";
import { getScreenPermission } from "../../utils/permissions";
import "../../styles/admin.css";
import { calculateDynamicPriority } from "../../utils/priority";

const API_BASE = (import.meta.env.VITE_API_BASE_URL) + "/api";
const getAuthToken = () => sessionStorage.getItem("authToken") || "";
const authHeaders = () => ({
  "Content-Type": "application/json",
  "Authorization": `Bearer ${getAuthToken()}`
});

const formatDateDDMMYYYY = (dateVal) => {
  if (!dateVal) return 'No Deadline';
  try {
    const str = String(dateVal).trim();
    const cleanStr = str.split('T')[0];
    const ymdMatch = cleanStr.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (ymdMatch) {
      const [, y, m, d] = ymdMatch;
      return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
    }
    const dmyMatch = cleanStr.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (dmyMatch) {
      const [, d, m, y] = dmyMatch;
      return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
    }
    const dateObj = new Date(dateVal);
    if (!isNaN(dateObj.getTime())) {
      const day = String(dateObj.getDate()).padStart(2, '0');
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const year = dateObj.getFullYear();
      return `${day}-${month}-${year}`;
    }
    return str;
  } catch (e) {
    return String(dateVal);
  }
};

// ===== CUSTOM DROPDOWN COMPONENT =====
const CustomDropdown = ({ value, options, onChange, label, enableSearch = true }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filteredOptions = (options || []).filter(opt =>
    String(opt).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          border: '1px solid #e2e8f0', borderRadius: '8px',
          padding: '6px 12px', fontSize: '13px', fontWeight: '500',
          color: '#475569', background: '#fff', cursor: 'pointer',
          fontFamily: 'Inter, sans-serif', minWidth: '120px',
          justifyContent: 'space-between'
        }}
      >
        {value} <ChevronDown size={14} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', right: 0,
          background: '#fff', border: '1px solid #e2e8f0',
          borderRadius: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          zIndex: 999, minWidth: '180px', maxWidth: '250px', overflow: 'hidden'
        }}>
          {enableSearch && options.length > 3 && (
            <div style={{ padding: '8px', borderBottom: '1px solid #f1f5f9', background: '#f8fafc' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: '#ffffff', border: '1px solid #cbd5e1',
                borderRadius: '6px', padding: '4px 8px'
              }}>
                <Search size={14} color="#64748b" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    border: 'none', outline: 'none', background: 'transparent',
                    width: '100%', fontSize: '12px', color: '#0f172a'
                  }}
                  autoFocus
                />
              </div>
            </div>
          )}
          <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
            {filteredOptions.length > 0 ? (
              filteredOptions.map(opt => (
                <div
                  key={opt}
                  onClick={() => { onChange(opt); setOpen(false); setSearch(""); }}
                  style={{
                    padding: '8px 14px', fontSize: '13px', fontWeight: '500',
                    cursor: 'pointer', color: opt === value ? '#fff' : '#374151',
                    background: opt === value ? '#2563eb' : 'transparent',
                    transition: 'background 0.15s'
                  }}
                  onMouseEnter={e => { if (opt !== value) e.currentTarget.style.background = '#f1f5f9'; }}
                  onMouseLeave={e => { if (opt !== value) e.currentTarget.style.background = 'transparent'; }}
                >
                  {opt}
                </div>
              ))
            ) : (
              <div style={{ padding: '10px 14px', fontSize: '12px', color: '#94a3b8', textAlign: 'center' }}>
                No results found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const AdminDashboard = ({ userRole, onLogout }) => {

  // ===== DYNAMIC DATA & STATES =====
  const [projFilter, setProjFilter] = useState("All Projects");
  const [mileFilter, setMileFilter] = useState("All Time");
  const [taskFilter, setTaskFilter] = useState("All Tasks");
  
  // Real-time counts fetched from DB
  const [companyCount, setCompanyCount] = useState(0);
  const [plantCount, setPlantCount] = useState(0);
  
  // Real-time lists fetched from DB for dynamic filtering
  const [projectsList, setProjectsList] = useState([]);
  const [milestonesList, setMilestonesList] = useState([]);
  const [tasksList, setTasksList] = useState([]);
  
  // Backend metrics state
  const [metrics, setMetrics] = useState(null);
  
  // User Name State
  const [userName, setUserName] = useState(() => sessionStorage.getItem("userName"));

  // Selected Member Performance Modal State
  const [selectedMemberModal, setSelectedMemberModal] = useState(null);

  useEffect(() => {
    if (selectedMemberModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [selectedMemberModal]);

  // Employees & Person Filter State
  const [employeesList, setEmployeesList] = useState([]);
  const [externalEmployeesList, setExternalEmployeesList] = useState([]);
  const [personFilter, setPersonFilter] = useState("All Persons");

  const fetchMetrics = async () => {
    try {
      const headers = authHeaders();
      const [resMetrics, resCompanies, resPlants, resProjLive, resMileLive, resTaskLive, resEmp, resExtEmp] = await Promise.all([
        fetch(`${API_BASE}/admin/dashboard/metrics`, { headers }),
        fetch(`${API_BASE}/companies`, { headers }),
        fetch(`${API_BASE}/plants`, { headers }),
        fetch(`${API_BASE}/project-live`, { headers }),
        fetch(`${API_BASE}/milestone-live`, { headers }),
        fetch(`${API_BASE}/task-live`, { headers }),
        fetch(`${API_BASE}/employees`, { headers }),
        fetch(`${API_BASE}/external-employees`, { headers }).catch(() => ({ ok: false }))
      ]);

      if (resMetrics.ok) {
        const data = await resMetrics.json();
        setMetrics(data);
      }
      if (resCompanies.ok) {
        const companies = await resCompanies.json();
        setCompanyCount(companies.length);
      }
      if (resPlants.ok) {
        const plants = await resPlants.json();
        setPlantCount(plants.length);
      }
      if (resProjLive.ok) {
        const projData = await resProjLive.json();
        setProjectsList(projData);
      }
      if (resMileLive.ok) {
        const mileData = await resMileLive.json();
        setMilestonesList(mileData);
      }
      if (resTaskLive.ok) {
        const taskData = await resTaskLive.json();
        setTasksList(taskData);
      }
      if (resEmp.ok) {
        const empData = await resEmp.json();
        setEmployeesList(empData);
      }
      if (resExtEmp && resExtEmp.ok) {
        const extData = await resExtEmp.json();
        setExternalEmployeesList(extData);
      }
    } catch (err) {
      console.error("Error fetching dashboard metrics:", err);
    }
  };

  useEffect(() => {
    const storedName = sessionStorage.getItem("userName");
    const email = sessionStorage.getItem("userEmail");
    if (storedName && storedName.trim() !== "" && storedName !== "User" && !storedName.includes("@")) {
      setUserName(storedName);
    } else if (email) {
      let namePart = email.split("@")[0].replace(/[0-9]/g, '');
      namePart = namePart.split(/[._-]/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      setUserName(namePart || "User");
    }
    fetchMetrics();
    const handleRefresh = () => fetchMetrics();
    window.addEventListener('bionova:refresh', handleRefresh);
    return () => window.removeEventListener('bionova:refresh', handleRefresh);
  }, []);

  const projectDataMap = { "All Projects": {}, "This Month": {}, "This Year": {} };
  const milestoneDataMap = { "This Month": {}, "Last Month": {}, "All Time": {} };
  const taskDataMap = { "All Tasks": {}, "This Week": {}, "This Month": {} };

  const getStartOfWeek = (d) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day;
    const sunday = new Date(date.setDate(diff));
    sunday.setHours(0, 0, 0, 0);
    return sunday;
  };

  const getEndOfWeek = (d) => {
    const start = getStartOfWeek(d);
    const saturday = new Date(start.setDate(start.getDate() + 6));
    saturday.setHours(23, 59, 59, 999);
    return saturday;
  };

  const getStartOfMonth = (d) => {
    const date = new Date(d.getFullYear(), d.getMonth(), 1);
    date.setHours(0, 0, 0, 0);
    return date;
  };

  const getEndOfMonth = (d) => {
    const date = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    date.setHours(23, 59, 59, 999);
    return date;
  };

  const getStartOfYear = (d) => {
    const date = new Date(d.getFullYear(), 0, 1);
    date.setHours(0, 0, 0, 0);
    return date;
  };

  const getEndOfYear = (d) => {
    const date = new Date(d.getFullYear(), 11, 31);
    date.setHours(23, 59, 59, 999);
    return date;
  };

  const projectMatchesFilter = (prj, filter) => {
    if (filter === "All Projects") return true;
    const now = new Date();
    let st = prj.stDt ? new Date(prj.stDt) : null;
    let end = prj.endDt ? new Date(prj.endDt) : null;
    if (!st && !end) return false;
    if (!st) st = end;
    if (!end) end = st;

    if (filter === "This Month") {
      const startOfMonth = getStartOfMonth(now);
      const endOfMonth = getEndOfMonth(now);
      return st <= endOfMonth && end >= startOfMonth;
    }
    if (filter === "This Year") {
      const startOfYear = getStartOfYear(now);
      const endOfYear = getEndOfYear(now);
      return st <= endOfYear && end >= startOfYear;
    }
    return true;
  };

  const milestoneMatchesFilter = (ms, filter) => {
    if (filter === "All Time") return true;
    const now = new Date();
    let st = ms.stDt ? new Date(ms.stDt) : null;
    let end = ms.endDt ? new Date(ms.endDt) : null;
    if (!st && !end) return false;
    if (!st) st = end;
    if (!end) end = st;

    if (filter === "This Month") {
      const startOfMonth = getStartOfMonth(now);
      const endOfMonth = getEndOfMonth(now);
      return st <= endOfMonth && end >= startOfMonth;
    }
    if (filter === "Last Month") {
      const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const startOfPrevMonth = getStartOfMonth(prevMonthDate);
      const endOfPrevMonth = getEndOfMonth(prevMonthDate);
      return st <= endOfPrevMonth && end >= startOfPrevMonth;
    }
    return true;
  };

  const taskMatchesFilter = (t, filter) => {
    if (filter === "All Tasks") return true;
    const now = new Date();
    let st = t.stDt ? new Date(t.stDt) : null;
    let end = t.endDt ? new Date(t.endDt) : null;
    if (!st && !end) return false;
    if (!st) st = end;
    if (!end) end = st;

    if (filter === "This Week") {
      const startOfWeek = getStartOfWeek(now);
      const endOfWeek = getEndOfWeek(now);
      return st <= endOfWeek && end >= startOfWeek;
    }
    if (filter === "This Month") {
      const startOfMonth = getStartOfMonth(now);
      const endOfMonth = getEndOfMonth(now);
      return st <= endOfMonth && end >= startOfMonth;
    }
    return true;
  };

  const now = new Date();

  const filteredProjects = projectsList.filter(p => projectMatchesFilter(p, projFilter));
  const filteredMilestones = milestonesList.filter(m => milestoneMatchesFilter(m, mileFilter));
  const filteredTasks = tasksList.filter(t => taskMatchesFilter(t, taskFilter));

  const pd = (filteredProjects.length > 0) ? {
    total: filteredProjects.length,
    completed: filteredProjects.filter(p => {
      const s = (p.prjSts || p.status || "").toUpperCase();
      return s === "CLOSED" || s === "COMPLETED";
    }).length,
    delayed: filteredProjects.filter(p => {
      const s = (p.prjSts || p.status || "").toUpperCase();
      if (s === "CLOSED" || s === "COMPLETED") return false;
      const endVal = p.endDt || p.endDate || p.tentEndDt;
      if (!endVal) return false;
      const end = new Date(endVal);
      if (isNaN(end.getTime())) return false;
      end.setHours(23, 59, 59, 999);
      if (end.getTime() >= now.getTime()) return false;
      const prio = calculateDynamicPriority(
        p.prjPrty || p.priority || 'LOW',
        p.stDt || p.tentStDt || p.startDate,
        p.endDt || p.tentEndDt || p.endDate,
        p.noOfDays || p.totalDays
      );
      return (prio.priority === 'CRITICAL' || prio.priorityId === 5) || (prio.priority !== 'ATMOST CRITICAL' && prio.priorityId !== 6);
    }).length,
    risk: filteredProjects.filter(p => {
      const s = (p.prjSts || p.status || "").toUpperCase();
      if (s === "CLOSED" || s === "COMPLETED") return false;
      const endVal = p.endDt || p.endDate || p.tentEndDt;
      if (!endVal) return false;
      const end = new Date(endVal);
      if (isNaN(end.getTime())) return false;
      end.setHours(23, 59, 59, 999);
      if (end.getTime() >= now.getTime()) return false;
      const prio = calculateDynamicPriority(
        p.prjPrty || p.priority || 'LOW',
        p.stDt || p.tentStDt || p.startDate,
        p.endDt || p.tentEndDt || p.endDate,
        p.noOfDays || p.totalDays
      );
      return prio.priority === 'ATMOST CRITICAL' || prio.priorityId === 6;
    }).length,
    track: filteredProjects.filter(p => {
      const s = (p.prjSts || p.status || "").toUpperCase();
      if (s === "CLOSED" || s === "COMPLETED") return false;
      const endVal = p.endDt || p.endDate || p.tentEndDt;
      if (!endVal) return true;
      const end = new Date(endVal);
      if (isNaN(end.getTime())) return true;
      end.setHours(23, 59, 59, 999);
      return end.getTime() >= now.getTime();
    }).length
  } : {
    total: metrics?.projectStatus?.total || 0,
    completed: metrics?.projectStatus?.completed || 0,
    delayed: metrics?.projectStatus?.delayed || 0,
    risk: metrics?.projectStatus?.atRisk || 0,
    track: metrics?.projectStatus?.onTrack || 0
  };

  const isMilestoneClosed = (m) => {
    const s = (m.mlstnSts || "").toUpperCase();
    if (s === "COMPLETED" || s === "CLOSED") return true;

    const mId = m.mid || m.mId || m.id || m.mlstnId;
    const mTasks = filteredTasks.filter(t => 
      t.mid === mId || t.mId === mId || t.m_id === mId || 
      t.drftMId === mId || t.drft_m_id === mId
    );
    if (mTasks.length > 0) {
      const closedTasks = mTasks.filter(t => {
        const ts = (t.taskSts || "").toUpperCase();
        return ts === "CLOSED" || ts === "COMPLETED";
      }).length;
      return closedTasks === mTasks.length;
    }
    return false;
  };

  const md = {
    total: filteredMilestones.length,
    completed: filteredMilestones.filter(m => isMilestoneClosed(m)).length,
    progress: filteredMilestones.filter(m => !isMilestoneClosed(m)).length,
    overdue: filteredMilestones.filter(m => {
      if (isMilestoneClosed(m)) return false;
      if (!m.endDt) return false;
      const end = new Date(m.endDt);
      end.setHours(23, 59, 59, 999);
      return end < now;
    }).length
  };

  const wipStatuses = ["WIP", "IN_PROGRESS", "IN PROGRESS", "SUBMIT_REVIEW", "UNDER_REVIEW", "UNDER REVIEW"];
  
  // Single, robust status extractor: task status may arrive as a nested
  // object ({statusNm}), a plain string, a numeric code, or under several
  // alternate key names depending on the endpoint. All task metrics below
  // use this so Closed tasks are classified consistently everywhere.
  const getTaskStatusString = (t) => {
    const raw =
      (t?.taskSts && typeof t.taskSts === "object"
        ? (t.taskSts.statusNm || t.taskSts.statusName || t.taskSts.name || t.taskSts.nm || "")
        : t?.taskSts) ||
      t?.taskStsNm ||
      t?.taskStatusNm ||
      t?.statusNm ||
      (t?.taskStatus && typeof t.taskStatus === "object"
        ? (t.taskStatus.statusNm || t.taskStatus.name || "")
        : t?.taskStatus) ||
      t?.status ||
      "";
    return String(raw).toUpperCase().trim();
  };

  const isTaskClosed = (t) => {
    const s = getTaskStatusString(t);
    return s === "COMPLETED" || s === "CLOSED" || s === "DONE" || s === "4";
  };

  const isTaskHold = (t) => {
    const s = getTaskStatusString(t);
    return s === "HOLD" || s === "ON_HOLD" || s === "ON HOLD" || s === "5";
  };

  const holdProjectIds = React.useMemo(() => {
    const ids = new Set();
    (projectsList || []).forEach(p => {
      const s = ((p.prjSts?.statusNm || p.prjSts || p.status || "").toString()).toUpperCase().trim();
      if (s === "ON HOLD" || s === "HOLD" || s === "PAUSED" || s === "INACTIVE" || p.sts === false) {
        const pid = p.prjId || p.id || p.drftPrjId;
        if (pid != null) ids.add(String(pid));
      }
    });
    return ids;
  }, [projectsList]);

  const isTaskInactive = (t) => {
    // Closed tasks are finished work, never "inactive" work.
    if (isTaskClosed(t)) return false;
    const tProjId = t.prjId ?? t.prj_id ?? t.drftPrjId;
    if (tProjId != null && holdProjectIds.has(String(tProjId))) return true;
    const s = getTaskStatusString(t);
    const stsStr = (t.sts ?? "").toString().toUpperCase().trim();
    return s === "INACTIVE" || s === "ON HOLD" || s === "HOLD" || t.sts === false || stsStr === "INACTIVE" || stsStr === "FALSE";
  };

  const td = {
    total: filteredTasks.length,
    active: filteredTasks.filter(t => !isTaskClosed(t) && !isTaskHold(t) && !isTaskInactive(t)).length,
    // Explicitly exclude Closed (and Completed) tasks from Inactive Tasks.
    inactive: filteredTasks.filter(t => !isTaskClosed(t) && isTaskInactive(t)).length,
    completed: filteredTasks.filter(t => isTaskClosed(t)).length,
    progress: filteredTasks.filter(t => wipStatuses.includes(getTaskStatusString(t))).length,
    todo: filteredTasks.filter(t => !isTaskClosed(t) && !wipStatuses.includes(getTaskStatusString(t))).length,
    overdue: filteredTasks.filter(t => {
      const s = getTaskStatusString(t);
      if (s === "COMPLETED" || s === "CLOSED" || s === "DONE") return false;
      if (!t.endDt) return false;
      const end = new Date(t.endDt);
      end.setHours(23, 59, 59, 999);
      return end < now;
    }).length
  };

  const overdueWip = filteredTasks.filter(t => {
    const s = getTaskStatusString(t);
    if (!wipStatuses.includes(s) || !t.endDt) return false;
    const end = new Date(t.endDt);
    end.setHours(23, 59, 59, 999);
    return end < now;
  }).length;

  const overdueTodo = filteredTasks.filter(t => {
    const s = getTaskStatusString(t);
    if (["COMPLETED", "CLOSED", ...wipStatuses].includes(s) || !t.endDt) return false;
    const end = new Date(t.endDt);
    end.setHours(23, 59, 59, 999);
    return end < now;
  }).length;

  const progressOnTime = Math.max(0, td.progress - overdueWip);
  const todoOnTime = Math.max(0, td.todo - overdueTodo);

  const getProjGradient = () => {
    const total = pd.total || 1;
    let p1 = (pd.track / total) * 100;
    let p2 = p1 + (pd.completed / total) * 100;
    let p3 = p2 + (pd.risk / total) * 100;
    let p4 = p3 + (pd.delayed / total) * 100;
    return `conic-gradient(#10b981 0% ${p1}%, #3b82f6 ${p1}% ${p2}%, #f59e0b ${p2}% ${p3}%, #ef4444 ${p3}% 100%)`;
  };

  const getMileGradient = () => {
    const total = md.total || 1;
    const onTimeProgress = Math.max(0, md.progress - md.overdue);
    let p1 = (md.completed / total) * 100;
    let p2 = p1 + (onTimeProgress / total) * 100;
    let p3 = p2 + (md.overdue / total) * 100;
    return `conic-gradient(#10b981 0% ${p1}%, #3b82f6 ${p1}% ${p2}%, #ef4444 ${p2}% 100%)`;
  };

  const getTaskGradient = () => {
    const total = td.total || 1;
    let p1 = (td.completed / total) * 100;
    let p2 = p1 + (progressOnTime / total) * 100;
    let p3 = p2 + (todoOnTime / total) * 100;
    return `conic-gradient(#10b981 0% ${p1}%, #3b82f6 ${p1}% ${p2}%, #f59e0b ${p2}% ${p3}%, #ef4444 ${p3}% 100%)`;
  };

  const activitiesToRender = React.useMemo(() => {
    return metrics?.systemActivities || [];
  }, [metrics?.systemActivities]);

  const deadlinesToRender = React.useMemo(() => {
    const list = metrics?.upcomingDeadlines || [];
    return list
      .filter(dl => {
        if (!dl.dueDate) return false;
        const s = ((dl.status || dl.taskSts || "").toString()).toUpperCase().trim();
        return s !== "CLOSED" && s !== "COMPLETED" && s !== "DONE";
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }, [metrics?.upcomingDeadlines]);

  const topProjectsToRender = React.useMemo(() => {
    if (metrics?.topProjects && metrics.topProjects.length >= 3) {
      return metrics.topProjects;
    }
    if (!projectsList || projectsList.length === 0) return [];

    return projectsList.map(p => {
      const pId = p.prjId || p.id;
      const pTasks = tasksList.filter(t => 
        t.prjId === pId || t.prj_id === pId || t.drftPrjId === pId
      );
      let progressPercent = 0;
      if (pTasks.length > 0) {
        const closedTasks = pTasks.filter(t => {
          const s = (t.taskSts || "").toUpperCase();
          return s === "CLOSED" || s === "COMPLETED";
        }).length;
        progressPercent = Math.round((closedTasks / pTasks.length) * 100);
      } else if ((p.prjSts || "").toUpperCase() === "CLOSED" || (p.prjSts || "").toUpperCase() === "COMPLETED") {
        progressPercent = 100;
      }
      return {
        projectId: pId,
        projectName: p.prjNm || p.name || "Project",
        projectCode: p.prjCd || p.code || "",
        progressPercent: progressPercent
      };
    }).sort((a, b) => b.progressPercent - a.progressPercent).slice(0, 4);
  }, [metrics?.topProjects, projectsList, tasksList]);

  const empMapById = React.useMemo(() => {
    const map = {};
    (employeesList || []).forEach(e => {
      const name = `${e.fstNm || e.firstName || ''} ${e.lstNm || e.lastName || ''}`.trim() || e.empNm || e.name || e.empCode || `Employee #${e.empId || e.id}`;
      if (e.empId !== undefined && e.empId !== null) map[String(e.empId)] = name;
      if (e.id !== undefined && e.id !== null) map[String(e.id)] = name;
      if (e.empCode) map[String(e.empCode)] = name;
    });
    return map;
  }, [employeesList]);

  const extMapById = React.useMemo(() => {
    const map = {};
    (externalEmployeesList || []).forEach(e => {
      const name = e.extEmpNm || e.ext_emp_nm || e.companyNm || e.company_nm || e.name || `External #${e.extEmpId || e.id}`;
      if (e.extEmpId !== undefined && e.extEmpId !== null) map[String(e.extEmpId)] = name;
      if (e.id !== undefined && e.id !== null) map[String(e.id)] = name;
      if (e.extEmpCd) map[String(e.extEmpCd)] = name;
    });
    return map;
  }, [externalEmployeesList]);

  const allPersonNames = React.useMemo(() => {
    const names = new Set();
    (employeesList || []).forEach(e => {
      const name = `${e.fstNm || e.firstName || ''} ${e.lstNm || e.lastName || ''}`.trim() || e.empNm || e.name;
      if (name) names.add(name);
    });
    (externalEmployeesList || []).forEach(e => {
      const name = e.extEmpNm || e.ext_emp_nm || e.name;
      if (name) names.add(name);
    });
    tasksList.forEach(t => {
      const targetId = t.empId || t.empid || t.executorId || t.executor_id;
      if (targetId && empMapById[String(targetId)]) {
        names.add(empMapById[String(targetId)]);
      }
      const extTargetId = t.extEmpId || t.ext_emp_id;
      if (extTargetId && extMapById[String(extTargetId)]) {
        names.add(extMapById[String(extTargetId)]);
      }
      if (t.extEmpNm && t.extEmpNm.trim()) {
        names.add(t.extEmpNm.trim());
      }
    });
    return Array.from(names).sort();
  }, [employeesList, externalEmployeesList, tasksList, empMapById, extMapById]);

  const teamPerformanceToRender = React.useMemo(() => {
    if (!tasksList || tasksList.length === 0) return [];

    const empMap = {};

    tasksList.forEach(t => {
      let empName = null;
      let isExternal = false;
      const targetEmpId = t.empId || t.empid || t.executorId || t.executor_id;
      const targetExtEmpId = t.extEmpId || t.ext_emp_id;
      const taskAsgnTo = (t.taskAsgnTo || t.taskasgnto || t.task_asgn_to || '').toUpperCase();

      if (taskAsgnTo === "EXTERNAL" || targetExtEmpId || t.extEmpNm || t.ext_emp_nm) {
        isExternal = true;
      }

      if (isExternal) {
        if (targetExtEmpId && extMapById[String(targetExtEmpId)]) {
          empName = extMapById[String(targetExtEmpId)];
        } else if (t.extEmpNm && t.extEmpNm.trim()) {
          empName = t.extEmpNm.trim();
        } else if (t.ext_emp_nm && t.ext_emp_nm.trim()) {
          empName = t.ext_emp_nm.trim();
        } else if (targetEmpId && extMapById[String(targetEmpId)]) {
          empName = extMapById[String(targetEmpId)];
        } else if (targetEmpId && empMapById[String(targetEmpId)]) {
          empName = empMapById[String(targetEmpId)];
        } else if (t.executorNm && t.executorNm.trim()) {
          empName = t.executorNm.trim();
        }
      } else {
        if (targetEmpId && empMapById[String(targetEmpId)]) {
          empName = empMapById[String(targetEmpId)];
        } else if (t.empCode && empMapById[String(t.empCode)]) {
          empName = empMapById[String(t.empCode)];
        } else if (t.executorNm && t.executorNm.trim()) {
          empName = t.executorNm.trim();
        } else if (t.executor_nm && t.executor_nm.trim()) {
          empName = t.executor_nm.trim();
        } else if (t.extEmpNm && t.extEmpNm.trim()) {
          empName = t.extEmpNm.trim();
          isExternal = true;
        } else if (t.ext_emp_nm && t.ext_emp_nm.trim()) {
          empName = t.ext_emp_nm.trim();
          isExternal = true;
        } else if (t.assignedTo && typeof t.assignedTo === 'string' && t.assignedTo.trim() && isNaN(t.assignedTo)) {
          empName = t.assignedTo.trim();
        } else if (t.createdByName && t.createdByName.trim()) {
          empName = t.createdByName.trim();
        } else if (t.assignedByNm && t.assignedByNm.trim()) {
          empName = t.assignedByNm.trim();
        }
      }

      if (!empName || empName.trim() === "" || empName.toLowerCase().includes("unassigned") || empName.toLowerCase() === "team member") {
        if (isExternal) {
          const extMatch = (externalEmployeesList || []).find(e =>
            String(e.extEmpId || e.id) === String(targetExtEmpId || targetEmpId || '')
          );
          if (extMatch) {
            empName = extMatch.extEmpNm || extMatch.ext_emp_nm || extMatch.companyNm || `External #${extMatch.extEmpId || extMatch.id}`;
          } else {
            empName = targetExtEmpId ? `External #${targetExtEmpId}` : "External Assignee";
          }
        } else {
          const empMatch = (employeesList || []).find(e => 
            String(e.empId || e.id) === String(targetEmpId || '') ||
            (t.empCode && (e.empCode === t.empCode || e.code === t.empCode))
          );
          if (empMatch) {
            empName = `${empMatch.fstNm || empMatch.firstName || ''} ${empMatch.lstNm || empMatch.lastName || ''}`.trim() || empMatch.empNm || empMatch.name || empMatch.empCode || `Employee #${empMatch.empId || empMatch.id}`;
          } else {
            empName = t.empCode ? `Employee (${t.empCode})` : (targetEmpId ? `Employee #${targetEmpId}` : null);
          }
        }
      }

      if (!empName) return;

      if (!isExternal) {
        const extMatch = (externalEmployeesList || []).find(e =>
          (e.extEmpNm && e.extEmpNm.toLowerCase() === empName.toLowerCase()) ||
          (e.ext_emp_nm && e.ext_emp_nm.toLowerCase() === empName.toLowerCase())
        );
        if (extMatch) isExternal = true;
        
        const empMatch = (employeesList || []).find(e => {
          const full = `${e.fstNm || ''} ${e.lstNm || ''}`.trim() || e.empNm || e.name;
          return full && full.toLowerCase() === empName.toLowerCase();
        });
        if (empMatch && (empMatch.empType === 'EXTERNAL' || empMatch.type === 'EXTERNAL' || empMatch.isExternal)) {
          isExternal = true;
        }
      }

      if (!empMap[empName]) {
        empMap[empName] = {
          name: empName,
          empId: t.empId || null,
          isExternal: isExternal,
          totalTasks: 0,
          completed: 0,
          overdue: 0,
          onTime: 0,
          taskList: []
        };
      } else if (isExternal) {
        empMap[empName].isExternal = true;
      }

      empMap[empName].totalTasks += 1;
      empMap[empName].taskList.push(t);

      const s = (t.taskSts || "").toUpperCase();
      if (s === "CLOSED" || s === "COMPLETED") {
        empMap[empName].completed += 1;
      } else {
        if (t.endDt && new Date(t.endDt).setHours(23, 59, 59, 999) < now.getTime()) {
          empMap[empName].overdue += 1;
        } else {
          empMap[empName].onTime += 1;
        }
      }
    });

    let list = Object.values(empMap).map(e => {
      let statusLabel = "On Track";
      let statusColor = "#2563eb";
      let statusBg = "#eff6ff";

      if (e.overdue > 0) {
        statusLabel = `Lagging (${e.overdue} Overdue)`;
        statusColor = "#dc2626";
        statusBg = "#fef2f2";
      } else if (e.completed > 0 && e.overdue === 0) {
        statusLabel = "Lead (Ahead)";
        statusColor = "#16a34a";
        statusBg = "#f0fdf4";
      }

      const scorePct = e.totalTasks > 0 ? Math.round((e.completed / e.totalTasks) * 100) : 0;
      return { ...e, statusLabel, statusColor, statusBg, scorePct };
    });

    if (personFilter !== "All Persons") {
      list = list.filter(e => e.name === personFilter);
    }

    return list.sort((a, b) => b.overdue - a.overdue);
  }, [tasksList, empMapById, extMapById, externalEmployeesList, employeesList, personFilter, now]);

  const screenPerm = getScreenPermission("ADMIN_DASHBOARD");
  if (!screenPerm.canView) {
    return (
      <AccessDenied
        title="Admin Dashboard"
        message="You do not have permission to view the Admin Dashboard. Please contact your administrator."
        userRole={userRole}
        onLogout={onLogout}
      />
    );
  }

  return (
    <div className="db-shell-container">
      <Sidebar userRole={userRole} onLogout={onLogout} />

      <div className="db-shell">
        
        <Header 
          title="Dashboard" 
          showSearch={false} 
          userName={userName} 
          userRole="Web Developer" 
          initials="SB" 
        />

        <main className="db-main">
          
          <div className="erp-kpi-grid">
            <div className="erp-kpi-card">
              <div className="kpi-icon-box bg-blue"><Factory size={26} color="#ffffff"/></div>
              <div className="kpi-content">
                <span className="kpi-title">Total Plants</span>
                <h2>{plantCount}</h2>
              </div>
            </div>
            <div className="erp-kpi-card">
              <div className="kpi-icon-box bg-purple"><FolderOpen size={26} color="#ffffff"/></div>
              <div className="kpi-content">
                <span className="kpi-title">Total Projects</span>
                <h2>{metrics ? metrics.activeProjectsCount : 0}</h2>
              </div>
            </div>
            <div className="erp-kpi-card">
              <div className="kpi-icon-box bg-orange"><Users size={26} color="#ffffff"/></div>
              <div className="kpi-content">
                <span className="kpi-title">Total Employees</span>
                <h2>{metrics ? metrics.employeeCount : 0}</h2>
              </div>
            </div>
            <div className="erp-kpi-card">
              <div className="kpi-icon-box bg-cyan"><ClipboardList size={26} color="#ffffff"/></div>
              <div className="kpi-content">
                <span className="kpi-title">Active Tasks</span>
                <h2>{td.active}</h2>
              </div>
            </div>
            <div className="erp-kpi-card">
              <div className="kpi-icon-box bg-green"><CheckSquare size={26} color="#ffffff"/></div>
              <div className="kpi-content">
                <span className="kpi-title">Inactive Tasks</span>
                <h2>{td.inactive}</h2>
              </div>
            </div>
            <div className="erp-kpi-card">
              <div className="kpi-icon-box bg-red"><Hourglass size={26} color="#ffffff"/></div>
              <div className="kpi-content">
                <span className="kpi-title">Delayed Tasks</span>
                <h2>{td.overdue}</h2>
              </div>
            </div>
          </div>

          <div className="db-charts-grid">
            <div className="db-card">
              <div className="db-card-header">
                <h3>Project Status Overview</h3>
                <CustomDropdown
                  value={projFilter}
                  options={Object.keys(projectDataMap)}
                  onChange={setProjFilter}
                />
              </div>
              <div className="db-chart-content">
                <div className="db-donut-chart" style={{ background: getProjGradient() }}>
                  <div className="donut-inner" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                    <h3 className="mb-0 fw-bold" style={{ lineHeight: 1 }}>{pd.total}</h3>
                    <p className="mb-0 mt-1" style={{ lineHeight: 1, fontSize: '14px' }}>Total</p>
                  </div>
                </div>
                <div className="db-chart-legend">
                  <div className="legend-item"><span className="dot dot-green"></span> On Track <b>{pd.track}</b></div>
                  <div className="legend-item"><span className="dot dot-blue"></span> Closed <b>{pd.completed}</b></div>
                  <div className="legend-item"><span className="dot dot-orange"></span> At Risk <b>{pd.risk}</b></div>
                  <div className="legend-item"><span className="dot dot-red"></span> Delayed <b>{pd.delayed}</b></div>
                </div>
              </div>
            </div>

            <div className="db-card">
              <div className="db-card-header">
                <h3>Milestone Progress</h3>
                <CustomDropdown
                  value={mileFilter}
                  options={Object.keys(milestoneDataMap)}
                  onChange={setMileFilter}
                />
              </div>
              <div className="db-chart-content">
                <div className="db-donut-chart" style={{ background: getMileGradient() }}>
                  <div className="donut-inner" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                    <h3 className="mb-0 fw-bold" style={{ lineHeight: 1 }}>{md.total}</h3>
                    <p className="mb-0 mt-1" style={{ lineHeight: 1, fontSize: '14px' }}>Milestones</p>
                  </div>
                </div>
                <div className="db-chart-legend">
                  <div className="legend-item"><span className="dot" style={{backgroundColor: '#9ca3af'}}></span> Total <b>{md.total}</b></div>
                  <div className="legend-item"><span className="dot dot-green"></span> Closed <b>{md.completed}</b></div>
                  <div className="legend-item"><span className="dot dot-blue"></span> In Progress <b>{Math.max(0, md.progress - md.overdue)}</b></div>
                  <div className="legend-item"><span className="dot dot-red"></span> Overdue <b>{md.overdue}</b></div>
                </div>
              </div>
            </div>

            <div className="db-card">
              <div className="db-card-header">
                <h3>Task Status Overview</h3>
                <CustomDropdown
                  value={taskFilter}
                  options={Object.keys(taskDataMap)}
                  onChange={setTaskFilter}
                />
              </div>
              <div className="db-chart-content">
                <div className="db-donut-chart" style={{ background: getTaskGradient() }}>
                  <div className="donut-inner" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                    <h3 className="mb-0 fw-bold" style={{ lineHeight: 1 }}>{td.total}</h3>
                    <p className="mb-0 mt-1" style={{ lineHeight: 1, fontSize: '14px' }}>Tasks</p>
                  </div>
                </div>
                <div className="db-chart-legend">
                  <div className="legend-item"><span className="dot dot-green"></span> Closed <b>{td.completed}</b></div>
                  <div className="legend-item"><span className="dot dot-blue"></span> In Progress <b>{progressOnTime}</b></div>
                  <div className="legend-item"><span className="dot dot-orange"></span> To Do <b>{todoOnTime}</b></div>
                  <div className="legend-item"><span className="dot dot-red"></span> Overdue <b>{td.overdue}</b></div>
                </div>
              </div>
            </div>
          </div>

          <div className="db-lists-grid">
            <div className="db-card list-card">
              <div className="db-card-header">
                <h3>Recent Activities</h3>
              </div>
              <div className="db-list">
                {activitiesToRender.length > 0 ? (
                  activitiesToRender.map((act, idx) => {
                    let icon = <Activity size={14} />;
                    let iconClass = "bg-orange-light text-orange";
                    const descLower = (act.description || "").toLowerCase();
                    if (descLower.includes("project")) {
                      icon = <Briefcase size={14} />;
                      iconClass = "bg-green-light text-green";
                    } else if (descLower.includes("milestone")) {
                      icon = <CheckSquare size={14} />;
                      iconClass = "bg-blue-light text-blue";
                    } else if (descLower.includes("employee")) {
                      icon = <Users size={14} />;
                      iconClass = "bg-purple-light text-purple";
                    }
                    return (
                      <div key={idx} className="list-item">
                        <div className={`list-icon ${iconClass}`}>{icon}</div>
                        <div className="list-text">
                          <p>{act.description}</p>
                          <span>{act.actor} • {act.timestamp}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-muted text-center py-4 mb-0" style={{ fontSize: '13px' }}>No recent activities</p>
                )}
              </div>
            </div>

            <div className="db-card list-card">
              <div className="db-card-header">
                <h3>Upcoming Deadlines</h3>
              </div>
              <div className="db-list">
                {deadlinesToRender.length > 0 ? (
                  deadlinesToRender.map((dl, idx) => {
                    const critical = dl.critical || dl.isCritical;
                    let formattedDate = "";
                    if (dl.dueDate) {
                      try {
                        const d = new Date(dl.dueDate);
                        if (!isNaN(d.getTime())) {
                          const dd = String(d.getDate()).padStart(2, '0');
                          const mm = String(d.getMonth() + 1).padStart(2, '0');
                          const yyyy = d.getFullYear();
                          formattedDate = `${dd}/${mm}/${yyyy}`;
                        } else {
                          formattedDate = dl.dueDate;
                        }
                      } catch (_) {
                        formattedDate = dl.dueDate;
                      }
                    }
                    return (
                      <div key={idx} className="list-item deadline-item">
                        <div className={`list-icon-clear ${critical ? "text-red" : "text-blue"}`}>
                          {critical ? <Flag size={16} fill="currentColor" /> : <CheckSquare size={16} />}
                        </div>
                        <div className="list-text">
                          <p>{dl.title}</p>
                          <span>{dl.projectName}</span>
                        </div>
                        <div className="deadline-date">
                          <strong>{formattedDate}</strong>
                          <span className={critical ? "text-red" : "text-orange"}>{dl.timeLeft}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: '24px 16px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
                    No upcoming deadlines
                  </div>
                )}
              </div>
            </div>

            <div className="db-card list-card">
              <div className="db-card-header">
                <h3>Top Projects by Progress</h3>
              </div>
              <div className="db-list project-progress-list">
                {topProjectsToRender.map((p, idx) => (
                  <div key={p.projectId || idx} className="progress-item">
                    <div className="progress-header">
                      <span>{p.projectName}{p.projectCode ? ` (${p.projectCode})` : ""}</span>
                      <strong>{Math.round(p.progressPercent)}%</strong>
                    </div>
                    <div className="progress-bar-bg">
                      <div className="progress-fill" style={{ width: `${p.progressPercent}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="db-card list-card" style={{ gridColumn: 'span 3 / span 3' }}>
              <div className="db-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ margin: 0 }}>Team Performance & Bottlenecks</h3>
                </div>
                <CustomDropdown
                  value={personFilter}
                  options={["All Persons", ...allPersonNames]}
                  onChange={setPersonFilter}
                />
              </div>
              <div className="db-list" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px', padding: '16px' }}>
                {teamPerformanceToRender.map((member, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedMemberModal(member)}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.08)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: member.isExternal ? 'linear-gradient(135deg, #8b5cf6, #6d28d9)' : 'linear-gradient(135deg, #3b82f6, #1d4ed8)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 'bold' }}>
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <strong style={{ fontSize: '14px', color: '#0f172a', display: 'block' }}>{member.name}</strong>
                            {member.isExternal && (
                              <span style={{
                                fontSize: '10px',
                                fontWeight: '700',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                background: '#f3e8ff',
                                color: '#7c3aed',
                                border: '1px solid #d8b4fe',
                                lineHeight: '1.2'
                              }}>
                                EXT
                              </span>
                            )}
                          </div>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>Click to view details</span>
                        </div>
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: '600', padding: '4px 10px', borderRadius: '12px', background: member.statusBg, color: member.statusColor }}>
                        {member.statusLabel}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: '10px' }}>
                      <span>Total Tasks: <strong>{member.totalTasks}</strong></span>
                      <span>Done: <strong style={{ color: '#16a34a' }}>{member.completed}</strong></span>
                      <span>Lag: <strong style={{ color: member.overdue > 0 ? '#dc2626' : '#64748b' }}>{member.overdue}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ===== ENTERPRISE ALL-PLANTS MODULES OVERVIEW ===== */}
          <ModuleDashboardsSummary
            scope="ALL"
            title="Enterprise Operations & Module Dashboards (All Plants)"
          />
        </main>
      </div>

      {selectedMemberModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '650px',
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid #e2e8f0',
            overflow: 'hidden'
          }}>
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid #f1f5f9',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#f8fafc',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px',
              width: '100%',
              boxSizing: 'border-box',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: selectedMemberModal.isExternal ? 'linear-gradient(135deg, #8b5cf6, #6d28d9)' : 'linear-gradient(135deg, #2563eb, #1d4ed8)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', fontWeight: 'bold', flexShrink: 0 }}>
                  {(selectedMemberModal.name || "T").charAt(0).toUpperCase()}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedMemberModal.name || "Unassigned"}</h3>
                    {selectedMemberModal.isExternal && (
                      <span style={{
                        fontSize: '11px',
                        fontWeight: '700',
                        padding: '2px 7px',
                        borderRadius: '4px',
                        background: '#f3e8ff',
                        color: '#7c3aed',
                        border: '1px solid #d8b4fe',
                        lineHeight: '1.2'
                      }}>
                        EXT
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>{selectedMemberModal.isExternal ? 'External Associate Performance & Schedule Health' : 'Team Member Performance & Schedule Health'}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedMemberModal(null)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  color: '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginLeft: 'auto'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto', flex: 1 }}>
              <div style={{
                background: selectedMemberModal.statusBg,
                border: `1px solid ${selectedMemberModal.statusColor}33`,
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <span style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>Current Health Status</span>
                  <h4 style={{ margin: '4px 0 0 0', color: selectedMemberModal.statusColor, fontSize: '18px', fontWeight: '700' }}>
                    {selectedMemberModal.statusLabel}
                  </h4>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Completion Rate</span>
                  <div style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>{selectedMemberModal.scorePct}%</div>
                </div>
              </div>

              {/* Metrics Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Total Assigned</span>
                  <h3 style={{ margin: '4px 0 0 0', color: '#1e293b' }}>{selectedMemberModal.totalTasks}</h3>
                </div>
                <div style={{ background: '#f0fdf4', padding: '12px 16px', borderRadius: '10px', border: '1px solid #bbf7d0', textAlign: 'center' }}>
                  <span style={{ fontSize: '12px', color: '#166534' }}>Completed</span>
                  <h3 style={{ margin: '4px 0 0 0', color: '#15803d' }}>{selectedMemberModal.completed}</h3>
                </div>
                <div style={{ background: selectedMemberModal.overdue > 0 ? '#fef2f2' : '#f8fafc', padding: '12px 16px', borderRadius: '10px', border: selectedMemberModal.overdue > 0 ? '1px solid #fecaca' : '1px solid #e2e8f0', textAlign: 'center' }}>
                  <span style={{ fontSize: '12px', color: selectedMemberModal.overdue > 0 ? '#991b1b' : '#64748b' }}>Lagging (Overdue)</span>
                  <h3 style={{ margin: '4px 0 0 0', color: selectedMemberModal.overdue > 0 ? '#dc2626' : '#1e293b' }}>{selectedMemberModal.overdue}</h3>
                </div>
              </div>

              {/* Task Breakdown List */}
              <div>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#1e293b' }}>Assigned Tasks Breakdown ({selectedMemberModal.taskList?.length || 0})</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '250px', overflowY: 'auto' }}>
                  {selectedMemberModal.taskList && selectedMemberModal.taskList.length > 0 ? (
                    [...selectedMemberModal.taskList]
                      .sort((a, b) => {
                        const getInfo = (t) => {
                          const raw = (t.taskSts?.statusNm || t.taskSts || t.tasksts || t.status || "OPEN").toString().toUpperCase().trim();
                          const isDone = raw === "COMPLETED" || raw === "CLOSED" || raw === "4";
                          const isHold = raw === "HOLD" || raw === "ON_HOLD" || raw === "ON HOLD";
                          const isDraft = raw === "DRAFT";
                          const isInProgress = raw === "WIP" || raw === "IN_PROGRESS" || raw === "IN PROGRESS" || raw === "UNDER_REVIEW" || raw === "SUBMIT_REVIEW" || raw === "REWORK";
                          const isLate = !isDone && t.endDt && new Date(t.endDt).setHours(23, 59, 59, 999) < now.getTime();
                          const isOpen = !isDone && !isHold && !isDraft && !isInProgress;

                          // 1. Overdue at the top (rank 1), Completed at the bottom (rank 6)
                          let rank = 3;
                          if (isLate) rank = 1;
                          else if (isInProgress) rank = 2;
                          else if (isOpen) rank = 3;
                          else if (isHold) rank = 4;
                          else if (isDraft) rank = 5;
                          else if (isDone) rank = 6;

                          return rank;
                        };

                        const rankA = getInfo(a);
                        const rankB = getInfo(b);
                        if (rankA !== rankB) {
                          return rankA - rankB;
                        }

                        // 2. Secondary sort: Date-wise (earliest due date first)
                        const getTime = (t) => {
                          if (!t || !t.endDt) return Infinity;
                          try {
                            const str = String(t.endDt).trim().split('T')[0];
                            const ymd = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
                            if (ymd) {
                              return new Date(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10)).getTime();
                            }
                            const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
                            if (dmy) {
                              return new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10)).getTime();
                            }
                            const dObj = new Date(t.endDt);
                            return isNaN(dObj.getTime()) ? Infinity : dObj.getTime();
                          } catch {
                            return Infinity;
                          }
                        };

                        const timeA = getTime(a);
                        const timeB = getTime(b);
                        if (timeA !== timeB) {
                          return timeA - timeB;
                        }

                        // 3. Fallback: alphabetical by task title/name
                        const nameA = (a.taskNm || a.name || "").toLowerCase();
                        const nameB = (b.taskNm || b.name || "").toLowerCase();
                        return nameA.localeCompare(nameB);
                      })
                      .map((t, idx) => {
                        const raw = (t.taskSts?.statusNm || t.taskSts || t.tasksts || t.status || "OPEN").toString().toUpperCase().trim();
                        const isDone = raw === "COMPLETED" || raw === "CLOSED" || raw === "4";
                        const isHold = raw === "HOLD" || raw === "ON_HOLD" || raw === "ON HOLD";
                        const isDraft = raw === "DRAFT";
                        const isInProgress = raw === "WIP" || raw === "IN_PROGRESS" || raw === "IN PROGRESS" || raw === "UNDER_REVIEW" || raw === "SUBMIT_REVIEW" || raw === "REWORK";
                        const isLate = !isDone && t.endDt && new Date(t.endDt).setHours(23, 59, 59, 999) < now.getTime();

                        let statusLabel = "OPEN";
                        let badgeColor = "#2563EB";
                        let badgeBg = "#eff6ff";
                        let cardBg = "#f8fafc";
                        let cardBorder = "#e2e8f0";

                        if (isLate) {
                          statusLabel = "OVERDUE (LAG)";
                          badgeColor = "#dc2626";
                          badgeBg = "#fee2e2";
                          cardBg = "#fef2f2";
                          cardBorder = "#fecaca";
                        } else if (isDone) {
                          statusLabel = "COMPLETED";
                          badgeColor = "#16A34A";
                          badgeBg = "#dcfce7";
                          cardBg = "#f0fdf4";
                          cardBorder = "#bbf7d0";
                        } else if (isHold) {
                          statusLabel = "HOLD";
                          badgeColor = "#7C3AED";
                          badgeBg = "#f3e8ff";
                          cardBg = "#faf5ff";
                          cardBorder = "#e9d5ff";
                        } else if (isInProgress) {
                          statusLabel = "IN PROGRESS";
                          badgeColor = "#F59E0B";
                          badgeBg = "#fef3c7";
                          cardBg = "#fffbe6";
                          cardBorder = "#fde68a";
                        } else if (isDraft) {
                          statusLabel = "DRAFT";
                          badgeColor = "#9CA3AF";
                          badgeBg = "#f3f4f6";
                          cardBg = "#f9fafb";
                          cardBorder = "#e5e7eb";
                        } else {
                          // Open
                          statusLabel = "OPEN";
                          badgeColor = "#2563EB";
                          badgeBg = "#eff6ff";
                          cardBg = "#f8fafc";
                          cardBorder = "#bfdbfe";
                        }

                        return (
                          <div key={idx} style={{
                            padding: '10px 14px',
                            borderRadius: '8px',
                            background: cardBg,
                            border: `1px solid ${cardBorder}`,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}>
                            <div>
                              <strong style={{ fontSize: '13px', color: '#1e293b', display: 'block' }}>{t.taskNm || t.name || 'Task'}</strong>
                              <span style={{ fontSize: '11px', color: '#64748b' }}>
                                Due: {t.endDt ? formatDateDDMMYYYY(t.endDt) : 'No Deadline'}
                              </span>
                            </div>
                            <span style={{
                              fontSize: '11px',
                              fontWeight: '600',
                              padding: '3px 8px',
                              borderRadius: '10px',
                              background: badgeBg,
                              color: badgeColor
                            }}>
                              {statusLabel}
                            </span>
                          </div>
                        );
                      })
                  ) : (
                    <div style={{ fontSize: '13px', color: '#64748b' }}>No tasks assigned.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;