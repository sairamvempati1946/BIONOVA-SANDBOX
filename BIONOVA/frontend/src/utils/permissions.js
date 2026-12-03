/**
 * permissions.js — Centralized RBAC permission helper for Frontend.
 */

const SCREEN_ALIASES = {
  DEPARTMENT_CREATION: ["DEPARTMENT_CREATION", "DEPT_CREATION"],
  DEPT_CREATION: ["DEPT_CREATION", "DEPARTMENT_CREATION"],
  DEPARTMENT_MAPPING: ["DEPARTMENT_MAPPING", "DEPT_MAPPING"],
  DEPT_MAPPING: ["DEPT_MAPPING", "DEPARTMENT_MAPPING"],
  GANTT_CHART: ["GANTT_CHART", "ALL_PROJECT_GANTT_CHART", "ALL_PROJECT_GANTT"],
  ALL_PROJECT_GANTT_CHART: ["ALL_PROJECT_GANTT_CHART", "GANTT_CHART", "ALL_PROJECT_GANTT"],
  ALL_PROJECT_GANTT: ["ALL_PROJECT_GANTT", "ALL_PROJECT_GANTT_CHART", "GANTT_CHART"],
  LIVE_PROJECT_LIST: ["LIVE_PROJECT_LIST", "PROJECT_LIST"],
  PROJECT_LIST: ["PROJECT_LIST", "LIVE_PROJECT_LIST"],
  MY_PROJECTS: ["MY_PROJECTS", "MY_PROJECT"],
  MY_PROJECT: ["MY_PROJECT", "MY_PROJECTS"],
  HARVESTING_MODULE: ["HARVESTING_MODULE", "HARVESTING_MANAGEMENT", "HARVESTING"],
  HARVESTING_MANAGEMENT: ["HARVESTING_MANAGEMENT", "HARVESTING_MODULE", "HARVESTING"],
  HARVESTING: ["HARVESTING", "HARVESTING_MODULE", "HARVESTING_MANAGEMENT"],
  DPR_MANAGEMENT: ["DPR_MANAGEMENT", "DPR", "DAILY_PROGRESS_REPORT"],
  DPR: ["DPR", "DPR_MANAGEMENT", "DAILY_PROGRESS_REPORT"],
  DAILY_PROGRESS_REPORT: ["DAILY_PROGRESS_REPORT", "DPR_MANAGEMENT", "DPR"]
};

export const getScreenPermission = (screenCode) => {
  const userRole = (sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "").toLowerCase();
  const isAdmin = userRole === "admin" || userRole === "super_admin" || userRole === "full_access";

  // Admins get full permissions across all modules
  if (isAdmin) {
    return { canView: true, canCreate: true, canEdit: true, canDelete: true };
  }

  const raw = sessionStorage.getItem("userPermissions") || localStorage.getItem("userPermissions");
  if (!raw) {
    // Fail closed for non-admin users if RBAC permissions are missing
    return { canView: false, canCreate: false, canEdit: false, canDelete: false };
  }

  try {
    const permissions = JSON.parse(raw);
    if (!Array.isArray(permissions)) {
      return { canView: false, canCreate: false, canEdit: false, canDelete: false };
    }
    const candidateCodes = SCREEN_ALIASES[screenCode] || [screenCode];
    const screenPerm = permissions.find(p => candidateCodes.includes(p.screenCode));
    if (!screenPerm) {
      return { canView: false, canCreate: false, canEdit: false, canDelete: false };
    }

    return {
      canView: !!(screenPerm.viewFlg ?? screenPerm.view_flg),
      canCreate: !!(screenPerm.addFlg ?? screenPerm.add_flg),
      canEdit: !!(screenPerm.editFlg ?? screenPerm.edit_flg),
      canDelete: !!(screenPerm.deleteFlg ?? screenPerm.delete_flg)
    };
  } catch (e) {
    console.warn("Failed to parse userPermissions from storage:", e);
    return { canView: false, canCreate: false, canEdit: false, canDelete: false };
  }
};

export const getCombinedScreenPermission = (...screenCodes) => {
  return screenCodes.reduce(
    (acc, code) => {
      const p = getScreenPermission(code);
      return {
        canView: acc.canView || p.canView,
        canCreate: acc.canCreate || p.canCreate,
        canEdit: acc.canEdit || p.canEdit,
        canDelete: acc.canDelete || p.canDelete
      };
    },
    { canView: false, canCreate: false, canEdit: false, canDelete: false }
  );
};
