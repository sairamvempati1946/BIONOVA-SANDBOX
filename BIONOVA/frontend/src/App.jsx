import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles/colors.css";
import "./styles/mobile-responsive.css"; // Added global mobile responsive styles

const ScrollToTop = () => {
  const { pathname, search, state } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const scrollContainers = document.querySelectorAll('.cc-shell, .cc-main, .proj-shell, .proj-main, .main-content, .ud-main, .cit-container, .cit-card, .sco-main, .sco-container, .sco-content, .inv-main, .vm-main, .main-layout');
    scrollContainers.forEach(el => { if (el) el.scrollTop = 0; });
  }, [pathname, search, state]);
  return null;
};

import Login from "./components/Login";
import ErrorBoundary from "./components/ErrorBoundary";
import AdminDashboard from "./components/Projectmanager/AdminDashboard";
import UserDashboard from "./components/Projectmanager/UserDashboard"; // New User Dashboard
import ProjectManagerDashboard from "./components/Projectmanager/ProjectManagerDashboard";
import CompanyCreation from "./components/Admin/CompanyMaster";
import PlantCreation from "./components/Admin/PlantMaster";
import AgriLandAllocation from "./components/Admin/LandMaster";
import DepartmentMapping from "./components/Admin/DepartmentMapping";
import DesignationCreation from "./components/Admin/DesignationMaster";
import Projects from "./components/User/Projects";
import Calendar from "./components/User/Calendar";
import UserTaskBoard from "./components/User/UserTaskBoard";
import ProjectCreation from "./components/Projectmanager/ProjectCreation";
import MilestoneCreation from "./components/Projectmanager/MilestoneCreation";
import EmployeeCreation from "./components/Projectmanager/EmployeeMaster";
import DepartmentCreation from "./components/Projectmanager/DepartmentMaster";
import TaskBoard from "./components/Projectmanager/TaskBoard";
import MyTasks from "./components/User/My Tasks";
import Profile from "./components/User/Profile";
import PublicHoliday from "./components/User/PublicHoliday";
import ProjectDetails from "./components/User/ProjectDetails";
import ProjectList from "./components/Projectmanager/ProjectList";
import AssignAccess from "./components/Projectmanager/AssignAccess";
import ProjectAccess from "./components/Projectmanager/ProjectAccess";
import Assignment from "./components/Assignment";
import ResetPassword from "./components/ResetPassword";
import AllProjectGanttChart from "./components/Projectmanager/AllProjectGanttChart";
import InventoryManagement from "./components/Admin/InventoryManagement";
import VendorManagement from "./components/Admin/VendorManagement";
import ExecutiveModule from "./components/Executive/ExecutiveModule";
import VisitorManagement from "./components/Admin/VisitorManagement";
import ProcurementManagement from "./components/Admin/ProcurementManagement";
import AssetMaintenance from "./components/Admin/AssetMaintenance";
import DispatchLogistics from "./components/Admin/DispatchLogistics";
import HarvestingModule from "./components/Admin/harvesting/HarvestingModule";
import DPRManagement from "./components/Projectmanager/DPRManagement";

const AppContent = () => {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("isLoggedIn") === "true" || sessionStorage.getItem("isLoggedIn") === "true";
  });
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState(() => {
    return localStorage.getItem("userRole") || sessionStorage.getItem("userRole") || "user";
  });

  useEffect(() => {
    const loggedIn = localStorage.getItem("isLoggedIn") === "true" || sessionStorage.getItem("isLoggedIn") === "true";
    const role = localStorage.getItem("userRole") || sessionStorage.getItem("userRole") || "user";
    setIsLoggedIn(loggedIn);
    setUserRole(role);
    setLoading(false);
  }, []);

  const getDashboardRoute = (role) => {
    const lowerRole = role?.toLowerCase() || '';
    if (lowerRole === 'admin' || lowerRole === 'super_admin' || lowerRole === 'full_access') {
      return '/dashboard';
    }

    // Check if backend or login returned a landing route
    const savedLandingRoute = sessionStorage.getItem("landingRoute") || localStorage.getItem("landingRoute");

    // Check RBAC permissions in sessionStorage / localStorage
    const rawPerms = sessionStorage.getItem("userPermissions") || localStorage.getItem("userPermissions");
    if (rawPerms) {
      try {
        const perms = JSON.parse(rawPerms);
        
        // 1. Admin Dashboard access -> /dashboard
        const hasAdminDashboard = perms.some(
          p => p.screenCode === 'ADMIN_DASHBOARD' && (p.viewFlg || p.view_flg)
        );
        if (hasAdminDashboard) {
          return '/dashboard';
        }

        // 2. Check if user has specific new operational module access:
        const hasInventory = perms.some(p => p.screenCode === 'INVENTORY_MANAGEMENT' && (p.viewFlg || p.view_flg));
        const hasVendor = perms.some(p => p.screenCode === 'VENDOR_MANAGEMENT' && (p.viewFlg || p.view_flg));
        const hasVisitor = perms.some(p => p.screenCode === 'VISITOR_MANAGEMENT' && (p.viewFlg || p.view_flg));
        const hasExecutive = perms.some(p => p.screenCode === 'EXECUTIVE_MODULE' && (p.viewFlg || p.view_flg));
        const hasProcurement = perms.some(p => p.screenCode === 'PROCUREMENT_MANAGEMENT' && (p.viewFlg || p.view_flg));
        const hasAsset = perms.some(p => p.screenCode === 'ASSET_MAINTENANCE' && (p.viewFlg || p.view_flg));
        const hasDispatch = perms.some(p => p.screenCode === 'FLEET_DISPATCH' && (p.viewFlg || p.view_flg));
        const hasHarvesting = perms.some(p => (p.screenCode === 'HARVESTING_MODULE' || p.screenCode === 'HARVESTING' || p.screenCode === 'HARVESTING_MANAGEMENT') && (p.viewFlg || p.view_flg));
        const hasDpr = perms.some(p => (p.screenCode === 'DPR_MANAGEMENT' || p.screenCode === 'DPR' || p.screenCode === 'DAILY_PROGRESS_REPORT') && (p.viewFlg || p.view_flg));
        const hasUserDashboard = perms.some(p => p.screenCode === 'USER_DASHBOARD' && (p.viewFlg || p.view_flg));
        const hasProjectDashboard = perms.some(p => (p.screenCode === 'PROJECT_DASHBOARD' || p.screenCode === 'PROJECT_CREATION') && (p.viewFlg || p.view_flg));

        // If user does not have User Dashboard or Project Dashboard, route to their module's first screen!
        if (!hasUserDashboard && !hasProjectDashboard) {
          if (hasInventory) return '/inventory';
          if (hasVendor) return '/vendor-management';
          if (hasVisitor) return '/visitor-management';
          if (hasExecutive) return '/executive';
          if (hasProcurement) return '/procurement';
          if (hasAsset) return '/asset-maintenance';
          if (hasDispatch) return '/dispatch-logistics';
          if (hasHarvesting) return '/harvesting';
          if (hasDpr) return '/dpr';
        }

        // If user's role specifically matches one of the operational modules:
        if (lowerRole.includes('inventory') && hasInventory) return '/inventory';
        if (lowerRole.includes('vendor') && hasVendor) return '/vendor-management';
        if (lowerRole.includes('visitor') && hasVisitor) return '/visitor-management';
        if (lowerRole.includes('executive') && hasExecutive) return '/executive';
        if ((lowerRole.includes('procurement') || lowerRole.includes('supply')) && hasProcurement) return '/procurement';
        if (lowerRole.includes('harvest') && hasHarvesting) return '/harvesting';
        if (lowerRole.includes('dpr') && hasDpr) return '/dpr';

        // 3. Project Dashboard access -> /pm-dashboard
        if (hasProjectDashboard && (lowerRole.includes('pm') || lowerRole.includes('project') || lowerRole.includes('manager') || !hasUserDashboard)) {
          return '/pm-dashboard';
        }

        // 4. User Dashboard access -> /user-dashboard
        if (hasUserDashboard) {
          return '/user-dashboard';
        }

        // 5. If savedLandingRoute is available, respect it
        if (savedLandingRoute && savedLandingRoute !== '/' && savedLandingRoute !== '/user-dashboard') {
          return savedLandingRoute;
        }

        // 6. Any other accessible screen
        const firstAllowed = perms.find(p => (p.viewFlg || p.view_flg));
        if (firstAllowed) {
          const SCREEN_PATHS = {
            'ADMIN_DASHBOARD': '/dashboard',
            'COMPANY_CREATION': '/company-creation',
            'PLANT_CREATION': '/plant-creation',
            'LAND_CREATION': '/agriland-allocation',
            'DEPARTMENT_CREATION': '/department-creation',
            'DEPT_CREATION': '/department-creation',
            'DEPARTMENT_MAPPING': '/department-mapping',
            'DEPT_MAPPING': '/department-mapping',
            'DESIGNATION_CREATION': '/designation-creation',
            'EMPLOYEE_CREATION': '/employee-creation',
            'PROJECT_CREATION': '/project-creation',
            'MILESTONE_CREATION': '/milestone-creation',
            'PROJECT_DASHBOARD': '/pm-dashboard',
            'LIVE_PROJECT_LIST': '/project-list',
            'PROJECT_LIST': '/project-list',
            'TASK_BOARD': '/task-board',
            'GANTT_CHART': '/all-project-gantt-chart',
            'ALL_PROJECT_GANTT_CHART': '/all-project-gantt-chart',
            'ALL_PROJECT_GANTT': '/all-project-gantt-chart',
            'USER_DASHBOARD': '/user-dashboard',
            'MY_TASK': '/my-tasks',
            'MY_PROJECTS': '/projects',
            'MY_PROJECT': '/projects',
            'CALENDAR': '/calendar',
            'USER_TASK_BOARD': '/user-task-board',
            'PUBLIC_HOLIDAYS': '/public-holidays',
            'PROFILE': '/profile',
            'INDIVIDUAL_TASK': '/assignment',
            'ASSIGN_ACCESS': '/assign-access',
            'PROJECT_ACCESS': '/project-access',
            'INVENTORY_MANAGEMENT': '/inventory',
            'VENDOR_MANAGEMENT': '/vendor-management',
            'EXECUTIVE_MODULE': '/executive',
            'VISITOR_MANAGEMENT': '/visitor-management',
            'PROCUREMENT_MANAGEMENT': '/procurement',
            'ASSET_MAINTENANCE': '/asset-maintenance',
            'FLEET_DISPATCH': '/dispatch-logistics',
            'HARVESTING_MANAGEMENT': '/harvesting',
            'HARVESTING': '/harvesting',
            'HARVESTING_MODULE': '/harvesting',
            'DPR_MANAGEMENT': '/dpr',
            'DPR': '/dpr',
            'DAILY_PROGRESS_REPORT': '/dpr'
          };
          if (SCREEN_PATHS[firstAllowed.screenCode]) {
            return SCREEN_PATHS[firstAllowed.screenCode];
          }
        }
      } catch (e) {
        console.warn("Error checking permissions in getDashboardRoute:", e);
      }
    }

    if (savedLandingRoute && savedLandingRoute !== '/') {
      return savedLandingRoute;
    }

    if (lowerRole === 'project_manager' || lowerRole === 'pm' || lowerRole === 'manager') {
      return '/pm-dashboard';
    } else {
      return '/user-dashboard';
    }
  };

  const handleLogin = (status, role, landingRoute) => {
    setIsLoggedIn(status);
    setUserRole(role);
    const targetRoute = landingRoute || getDashboardRoute(role);
    navigate(targetRoute, { replace: true });
  };

  const handleLogout = () => {
    const hiddenNotifs = localStorage.getItem("hiddenNotifIds");
    const rememberedEmail = localStorage.getItem("rememberedEmail");
    const rememberedPassword = localStorage.getItem("rememberedPassword");
    localStorage.clear();
    if (hiddenNotifs) localStorage.setItem("hiddenNotifIds", hiddenNotifs);
    if (rememberedEmail) localStorage.setItem("rememberedEmail", rememberedEmail);
    if (rememberedPassword) localStorage.setItem("rememberedPassword", rememberedPassword);
    sessionStorage.clear();
    setIsLoggedIn(false);
    setUserRole("user");
    navigate("/", { replace: true });
  };

  const { pathname } = useLocation();
  if (loading) return null;

  return (
    <ErrorBoundary resetKey={pathname}>
      <Routes>
      <Route path="/" element={!isLoggedIn ? <Login onLogin={handleLogin} /> : <Navigate to={getDashboardRoute(userRole)} replace />} />

      {/* Dashboards */}
      <Route path="/dashboard" element={isLoggedIn ? <AdminDashboard userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/user-dashboard" element={isLoggedIn ? <UserDashboard userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/pm-dashboard" element={isLoggedIn ? <ProjectManagerDashboard userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />

      {/* Common Routes */}
      <Route path="/projects" element={isLoggedIn ? <Projects userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/project-list" element={isLoggedIn ? <ProjectList userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/project-details/:id" element={isLoggedIn ? <ProjectDetails userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/calendar" element={isLoggedIn ? <Calendar userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />

      {/* Admin Features */}
      <Route path="/company-creation" element={isLoggedIn ? <CompanyCreation onLogout={handleLogout} userRole={userRole} /> : <Navigate to="/" replace />} />
      <Route path="/plant-creation" element={isLoggedIn ? <PlantCreation userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/agriland-allocation" element={isLoggedIn ? <AgriLandAllocation userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/department-mapping" element={isLoggedIn ? <DepartmentMapping userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/designation-creation" element={isLoggedIn ? <DesignationCreation userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/inventory" element={isLoggedIn ? <InventoryManagement userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/inventory/vendors" element={<Navigate to="/vendor-management" replace />} />
      <Route path="/inventory/:submodule" element={isLoggedIn ? <InventoryManagement userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/vendor-management" element={isLoggedIn ? <VendorManagement userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/executive" element={isLoggedIn ? <ExecutiveModule userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/executive/:submodule" element={isLoggedIn ? <ExecutiveModule userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/visitor-management" element={isLoggedIn ? <VisitorManagement userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/visitor-management/:submodule" element={isLoggedIn ? <VisitorManagement userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/procurement" element={isLoggedIn ? <ProcurementManagement userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/procurement/:tab" element={isLoggedIn ? <ProcurementManagement userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/asset-maintenance" element={isLoggedIn ? <AssetMaintenance userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/asset-maintenance/:tab" element={isLoggedIn ? <AssetMaintenance userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/dispatch-logistics" element={isLoggedIn ? <DispatchLogistics userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/dispatch-logistics/:tab" element={isLoggedIn ? <DispatchLogistics userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/dpr" element={isLoggedIn ? <DPRManagement userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/dpr/:id" element={isLoggedIn ? <DPRManagement userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/harvesting" element={isLoggedIn ? <HarvestingModule userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/harvesting/:tab" element={isLoggedIn ? <HarvestingModule userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />

      {/* Project Manager Features */}
      <Route path="/project-creation" element={isLoggedIn ? <ProjectCreation userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/milestone-creation" element={isLoggedIn ? <MilestoneCreation userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/task-board" element={isLoggedIn ? <TaskBoard userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/my-tasks" element={isLoggedIn ? <MyTasks userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/user-task-board" element={isLoggedIn ? <UserTaskBoard userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/all-project-gantt-chart" element={isLoggedIn ? <AllProjectGanttChart userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/employee-creation" element={isLoggedIn ? <EmployeeCreation userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/department-creation" element={isLoggedIn ? <DepartmentCreation userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/profile" element={isLoggedIn ? <Profile userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/public-holidays" element={isLoggedIn ? <PublicHoliday userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/assign-access" element={isLoggedIn ? <AssignAccess userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route
        path="/project-access"
        element={
          isLoggedIn
            ? <ProjectAccess userRole={userRole} onLogout={handleLogout} />
            : <Navigate to="/" replace />
        }
      />
      <Route path="/assignment" element={isLoggedIn ? <Assignment userRole={userRole} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/external-task/:token" element={<MyTasks />} />

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  );
};

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppContent />
    </BrowserRouter>
  );
}
export default App;