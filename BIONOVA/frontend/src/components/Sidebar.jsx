import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { House, Building, Wheat, Boxes, ShieldCheck, TrendingUp, Users, Calendar, Settings, Factory, MapPinned, FolderPlus, Folder, ChevronDown, ChevronRight, LogOut, ClipboardCheck, ClipboardList, User, X, PanelLeftOpen, PanelLeftClose, FileText, Briefcase, Lock, Truck, Wrench, ShoppingCart } from "lucide-react";
import "../styles/sidebar.css";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("authToken") || localStorage.getItem("authToken");
  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token || ""}`
  };
};

const Sidebar = ({ onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(
    localStorage.getItem("sidebarCollapsed") === "true"
  );
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const [menuItems, setMenuItems] = useState([]);
  const [singleItems, setSingleItems] = useState([]);
  const [openDropdowns, setOpenDropdowns] = useState({});
  const [openSubDropdowns, setOpenSubDropdowns] = useState({
    gateManagement: false,
    securityManagement: false,
    visitorTracking: false,
    procurementManagement: false,
    assetMaintenance: false,
    dispatchLogistics: false
  });
  const [hasNoAccess, setHasNoAccess] = useState(false);
  const [isRouteForbidden, setIsRouteForbidden] = useState(false);

  useEffect(() => {
    const loadSidebarMenu = async () => {
      const empId = sessionStorage.getItem("empId") || localStorage.getItem("empId");
      const userRole = (sessionStorage.getItem("userRole") || localStorage.getItem("userRole") || "").toLowerCase();
      const isAdmin = userRole === "admin" || userRole === "super_admin" || userRole === "full_access";

      const SCREEN_MAPPING = {
        'ADMIN_DASHBOARD': { path: '/dashboard', icon: House },
        'COMPANY_CREATION': { path: '/company-creation', icon: Building },
        'PLANT_CREATION': { path: '/plant-creation', icon: Factory },
        'LAND_CREATION': { path: '/agriland-allocation', icon: MapPinned },
        'DEPARTMENT_CREATION': { path: '/department-creation', icon: Settings },
        'DEPT_CREATION': { path: '/department-creation', icon: Settings },
        'DEPARTMENT_MAPPING': { path: '/department-mapping', icon: Settings },
        'DEPT_MAPPING': { path: '/department-mapping', icon: Settings },
        'DESIGNATION_CREATION': { path: '/designation-creation', icon: Briefcase },
        'EMPLOYEE_CREATION': { path: '/employee-creation', icon: User },

        'PROJECT_CREATION': { path: '/project-creation', icon: FolderPlus },
        'MILESTONE_CREATION': { path: '/milestone-creation', icon: FolderPlus },
        'PROJECT_DASHBOARD': { path: '/pm-dashboard', icon: FolderPlus },
        'LIVE_PROJECT_LIST': { path: '/project-list', icon: FolderPlus },
        'PROJECT_LIST': { path: '/project-list', icon: FolderPlus },

        'TASK_BOARD': { path: '/task-board', icon: FolderPlus },
        'GANTT_CHART': { path: '/all-project-gantt-chart', icon: FolderPlus },
        'ALL_PROJECT_GANTT_CHART': { path: '/all-project-gantt-chart', icon: FolderPlus },
        'ALL_PROJECT_GANTT': { path: '/all-project-gantt-chart', icon: FolderPlus },

        'USER_DASHBOARD': { path: '/user-dashboard', icon: House },
        'MY_TASK': { path: '/my-tasks', icon: ClipboardCheck },
        'MY_PROJECTS': { path: '/projects', icon: FolderPlus },
        'MY_PROJECT': { path: '/projects', icon: FolderPlus },
        'CALENDAR': { path: '/calendar', icon: Calendar },
        'USER_TASK_BOARD': { path: '/user-task-board', icon: ClipboardCheck, displayName: "Task Board" },

        'PUBLIC_HOLIDAYS': { path: '/public-holidays', icon: Calendar },
        'PROFILE': { path: '/profile', icon: User },
        'INDIVIDUAL_TASK': { path: '/assignment', icon: FileText, displayName: "Assignment" },

        'ASSIGN_ACCESS': { path: '/assign-access', icon: ClipboardCheck },
        'PROJECT_ACCESS': { path: '/project-access', icon: FolderPlus },
        'INVENTORY_MANAGEMENT': { path: '/inventory', icon: Boxes, displayName: "Inventory" },
        'VENDOR_MANAGEMENT': { path: '/vendor-management', icon: Briefcase, displayName: "Vendor Management" },
        'VISITOR_MANAGEMENT': { path: '/visitor-management', icon: ShieldCheck, displayName: "Visitor Management" },
        'EXECUTIVE_MODULE': { path: '/executive', icon: TrendingUp, displayName: "Executive Overview" },
        'PROCUREMENT_MANAGEMENT': { path: '/procurement', icon: ShoppingCart, displayName: "Procurement & PO" },
        'ASSET_MAINTENANCE': { path: '/asset-maintenance', icon: Wrench, displayName: "Asset Maintenance (CMMS)" },
        'FLEET_DISPATCH': { path: '/dispatch-logistics', icon: Truck, displayName: "Fleet & Dispatch Logistics" },
        'HARVESTING_MANAGEMENT': { path: '/harvesting', icon: Wheat, displayName: "Harvesting" },
        'HARVESTING': { path: '/harvesting', icon: Wheat, displayName: "Harvesting" },
        'HARVESTING_MODULE': { path: '/harvesting', icon: Wheat, displayName: "Harvesting" },
        'DPR_MANAGEMENT': { path: '/dpr', icon: ClipboardList, displayName: "Daily Progress Report" },
        'DPR': { path: '/dpr', icon: ClipboardList, displayName: "Daily Progress Report" },
        'DAILY_PROGRESS_REPORT': { path: '/dpr', icon: ClipboardList, displayName: "Daily Progress Report" }
      };

      const buildMenuFromScreens = (allowedScreens) => {
        const groups = {};
        let standalone = [];

        allowedScreens.forEach(screen => {
          const mapped = SCREEN_MAPPING[screen.screenCode];
          if (!mapped) return;

          const displayName = mapped.displayName || screen.screenNm;
          const item = {
            name: displayName,
            path: mapped.path,
            icon: mapped.icon,
            code: screen.screenCode
          };

          const dropdownGroups = ['Company Master', 'Project', 'User'];
          if (screen.screenCode === 'INVENTORY_MANAGEMENT' || screen.screenCode === 'VENDOR_MANAGEMENT' || screen.screenCode === 'EXECUTIVE_MODULE' || screen.screenCode === 'VISITOR_MANAGEMENT' || screen.screenCode === 'PROCUREMENT_MANAGEMENT' || screen.screenCode === 'ASSET_MAINTENANCE' || screen.screenCode === 'FLEET_DISPATCH' || screen.screenCode === 'HARVESTING_MANAGEMENT' || screen.screenCode === 'HARVESTING' || screen.screenCode === 'HARVESTING_MODULE' || screen.screenCode === 'DPR_MANAGEMENT' || screen.screenCode === 'DPR' || screen.screenCode === 'DAILY_PROGRESS_REPORT') {
            // Inventory, Executive, Visitor Management, Supply Chain, DPR, and standalone Harvesting are positioned below explicitly
            return;
          }
          if (dropdownGroups.includes(screen.groupNm)) {
            if (!groups[screen.groupNm]) {
              groups[screen.groupNm] = [];
            }
            groups[screen.groupNm].push(item);
          } else {
            standalone.push(item);
          }
        });

        // Add Inventory dropdown group (just like Company Master) with dashboard + all submodules
        const hasInventoryAccess = isAdmin || allowedScreens.some(s => s.screenCode === 'INVENTORY_MANAGEMENT' && (s.viewFlg !== false));
        if (hasInventoryAccess || (allowedScreens.length === 0 && !empId)) {
          groups['Inventory'] = [
            { name: "Inventory Dashboard", path: "/inventory/dashboard", code: "INVENTORY_MANAGEMENT" },
            { name: "Agri & Feedstock Stock", path: "/inventory/agri-stock", code: "INVENTORY_MANAGEMENT" },
            { name: "Plant Construction BOM", path: "/inventory/civil-bom", code: "INVENTORY_MANAGEMENT" },
            { name: "Fasteners & Hardware", path: "/inventory/fasteners", code: "INVENTORY_MANAGEMENT" },
            { name: "Piping & Instrumentation", path: "/inventory/piping", code: "INVENTORY_MANAGEMENT" },
            { name: "Equipment Warranty", path: "/inventory/warranty", code: "INVENTORY_MANAGEMENT" },
            { name: "Alerts & Expiry Center", path: "/inventory/alerts", code: "INVENTORY_MANAGEMENT" },
            { name: "Warehouse & Weighbridge", path: "/inventory/weightbridge", code: "INVENTORY_MANAGEMENT" }
          ];
        }

        // Add Visitor Management dropdown group with all four categories and submodules
        const hasVisitorAccess = isAdmin || allowedScreens.some(s => s.screenCode === 'VISITOR_MANAGEMENT' && (s.viewFlg !== false));
        if (hasVisitorAccess || (allowedScreens.length === 0 && !empId)) {
          groups['Visitor Management'] = [
            { name: "Visitor Dashboard", path: "/visitor-management/dashboard", code: "VISITOR_MANAGEMENT" },
            { name: "Visitor Registration", path: "/visitor-management/registration", code: "VISITOR_MANAGEMENT" },
            { name: "Visitor List", path: "/visitor-management/list", code: "VISITOR_MANAGEMENT" },
            { name: "Visit Request", path: "/visitor-management/request", code: "VISITOR_MANAGEMENT" },
            { name: "Appointment Management", path: "/visitor-management/appointments", code: "VISITOR_MANAGEMENT" },
            { name: "Visitor Approval", path: "/visitor-management/approvals", code: "VISITOR_MANAGEMENT" },

            // Gate Management (Folder Inside Folder)
            {
              name: "Gate Management",
              key: "gateManagement",
              isSubFolder: true,
              code: "VISITOR_MANAGEMENT",
              children: [
                { name: "Visitor Check-In", path: "/visitor-management/gate-checkin" },
                { name: "Visitor Check-Out", path: "/visitor-management/gate-checkout" },
                { name: "Gate Pass Management", path: "/visitor-management/gate-pass" },
                { name: "QR Code Verification", path: "/visitor-management/qr-verification", badge: "Soon" }
              ]
            },

            // Security Management (Folder Inside Folder)
            {
              name: "Security Management",
              key: "securityManagement",
              isSubFolder: true,
              code: "VISITOR_MANAGEMENT",
              children: [
                { name: "Vehicle Management", path: "/visitor-management/security-vehicles" },
                { name: "Material Inward", path: "/visitor-management/material-inward" },
                { name: "Material Outward", path: "/visitor-management/material-outward" },
                { name: "Safety Clearance", path: "/visitor-management/safety-clearance" },
                { name: "Visitor Access Management", path: "/visitor-management/access-management" }
              ]
            },

            // Visitor Tracking (Folder Inside Folder)
            {
              name: "Visitor Tracking",
              key: "visitorTracking",
              isSubFolder: true,
              code: "VISITOR_MANAGEMENT",
              children: [
                { name: "Currently Inside Visitors", path: "/visitor-management/live-tracking" },
                { name: "Visitor History", path: "/visitor-management/history" },
                { name: "Overdue Visitor Tracking", path: "/visitor-management/overdue-tracking" },
                { name: "Visitor Configuration", path: "/visitor-management/configuration" }
              ]
            }
          ];
        }

        // Add Executive Overview dropdown group (just like Company Master and Inventory) with all 8 submodules
        const hasExecutiveAccess = isAdmin || allowedScreens.some(s => s.screenCode === 'EXECUTIVE_MODULE' && (s.viewFlg !== false));
        if (hasExecutiveAccess || (allowedScreens.length === 0 && !empId)) {
          groups['Executive Overview'] = [
            { name: "Executive Cockpit", path: "/executive", code: "EXECUTIVE_MODULE" },
            { name: "Expansion Pipeline", path: "/executive/pipeline", code: "EXECUTIVE_MODULE" },
            { name: "Budget vs Actual Tracker", path: "/executive/budget-variance", code: "EXECUTIVE_MODULE" },
            { name: "Multi-Stream Revenue", path: "/executive/revenue", code: "EXECUTIVE_MODULE" },
            { name: "Compliance & ESG Registry", path: "/executive/compliance-esg", code: "EXECUTIVE_MODULE" },
            { name: "Treasury & Sourcing", path: "/executive/treasury", code: "EXECUTIVE_MODULE" },
            { name: "Project Financing & Escrow", path: "/executive/escrow", code: "EXECUTIVE_MODULE" },
            { name: "Executive Alert Center", path: "/executive/alerts", code: "EXECUTIVE_MODULE" },
            { name: "CapEx & Project Analytics", path: "/executive/capex-analytics", code: "EXECUTIVE_MODULE" }
          ];
        }

        // Add Supply Chain, Fleet & Plant Operations dropdown group with nested submodules (matching Visitor Management)
        const hasProcurementAccess = isAdmin || (allowedScreens.length === 0 && !empId) || allowedScreens.some(s =>
          s.screenCode === 'PROCUREMENT_MANAGEMENT' && (s.viewFlg !== false)
        );
        const hasAssetAccess = isAdmin || (allowedScreens.length === 0 && !empId) || allowedScreens.some(s =>
          s.screenCode === 'ASSET_MAINTENANCE' && (s.viewFlg !== false)
        );
        const hasDispatchAccess = isAdmin || (allowedScreens.length === 0 && !empId) || allowedScreens.some(s =>
          s.screenCode === 'FLEET_DISPATCH' && (s.viewFlg !== false)
        );
        if (hasProcurementAccess || hasAssetAccess || hasDispatchAccess || (allowedScreens.length === 0 && !empId)) {
          const scoGroups = [];
          if (hasProcurementAccess || (allowedScreens.length === 0 && !empId)) {
            scoGroups.push({
              name: "Procurement & PO",
              key: "procurementManagement",
              isSubFolder: true,
              code: "PROCUREMENT_MANAGEMENT",
              children: [
                { name: "Procurement Dashboard", path: "/procurement/dashboard" },
                { name: "Purchase Orders (PO)", path: "/procurement/pos" },
                { name: "Purchase Requisitions (PR)", path: "/procurement/requisitions" },
                { name: "Vendor & Supplier Directory", path: "/procurement/vendors" },
                { name: "Delivery Notes & GRN", path: "/procurement/deliveries" }
              ]
            });
          }
          if (hasAssetAccess || (allowedScreens.length === 0 && !empId)) {
            scoGroups.push({
              name: "Asset Maintenance (CMMS)",
              key: "assetMaintenance",
              isSubFolder: true,
              code: "ASSET_MAINTENANCE",
              children: [
                { name: "Asset Maintenance Dashboard", path: "/asset-maintenance/dashboard" },
                { name: "Machinery & Assets Registry", path: "/asset-maintenance/assets" },
                { name: "Preventive Maintenance (PM)", path: "/asset-maintenance/schedules" },
                { name: "Breakdown Incidents", path: "/asset-maintenance/incidents" },
                { name: "Servicing Cost & Spares", path: "/asset-maintenance/costs" }
              ]
            });
          }
          if (hasDispatchAccess || (allowedScreens.length === 0 && !empId)) {
            scoGroups.push({
              name: "Fleet & Dispatch Logistics",
              key: "dispatchLogistics",
              isSubFolder: true,
              code: "FLEET_DISPATCH",
              children: [
                { name: "Dispatch Logistics Dashboard", path: "/dispatch-logistics/dashboard" },
                { name: "Vehicle Trip Sheets", path: "/dispatch-logistics/trips" },
                { name: "Driver Roster & Allocation", path: "/dispatch-logistics/drivers" },
                { name: "Weighbridge Slip Logs", path: "/dispatch-logistics/weighbridge" },
                { name: "Route Tracking & Telemetry", path: "/dispatch-logistics/routes" },
                { name: "Perishables & Cold Chain Temp", path: "/dispatch-logistics/temperature" }
              ]
            });
          }
          groups['Supply Chain & Operations'] = scoGroups;
        }

        // Add Harvesting dropdown group with Dashboard + all four submodules from the Harvesting Module
        const hasHarvestingAccess = isAdmin || (allowedScreens.length === 0 && !empId) || allowedScreens.some(s =>
          (s.screenCode === 'HARVESTING_MANAGEMENT' || s.screenCode === 'HARVESTING' || s.screenCode === 'HARVESTING_MODULE') && (s.viewFlg !== false)
        );
        if (hasHarvestingAccess || (allowedScreens.length === 0 && !empId)) {
          groups['Harvesting'] = [
            { name: "Harvesting Dashboard", path: "/harvesting/dashboard", code: "HARVESTING" },
            { name: "Active Harvesting Cycles", path: "/harvesting/harvest-cycles", code: "HARVESTING" },
            { name: "Contracted Plantation Blocks (1,200 Ac)", path: "/harvesting/plantation-parcels", code: "HARVESTING" },
            { name: "Forage Harvesters & Machinery Fleet", path: "/harvesting/machinery-fleet", code: "HARVESTING" },
            { name: "Silage Bunkers & Ensiling Reserve (6,720 MT)", path: "/harvesting/silage-bunkers", code: "HARVESTING" }
          ];
        }

        const config = [];
        const groupIcons = {
          'Company Master': Building,
          'Project': FolderPlus,
          'User': Users,
          'Inventory': Boxes,
          'Visitor Management': ShieldCheck,
          'Executive Overview': TrendingUp,
          'Supply Chain & Operations': Truck,
          'Harvesting': Wheat
        };
        const groupKeys = {
          'Company Master': 'company',
          'Project': 'project',
          'User': 'userMaster',
          'Inventory': 'inventory',
          'Visitor Management': 'visitorManagement',
          'Executive Overview': 'executive',
          'Supply Chain & Operations': 'supplyChain',
          'Harvesting': 'harvesting'
        };

        const PROJECT_ORDER = [
          'PROJECT_DASHBOARD',
          'PROJECT_CREATION',
          'MILESTONE_CREATION',
          'TASK_BOARD',
          'GANTT_CHART',
          'ALL_PROJECT_GANTT_CHART',
          'ALL_PROJECT_GANTT'
        ];
        if (groups['Project']) {
          groups['Project'].sort((a, b) => {
            const indexA = PROJECT_ORDER.indexOf(a.code);
            const indexB = PROJECT_ORDER.indexOf(b.code);
            if (indexA === -1 && indexB === -1) return 0;
            if (indexA === -1) return 1;
            if (indexB === -1) return -1;
            return indexA - indexB;
          });
        }

        const GROUP_ORDER = ['Company Master', 'Project', 'User', 'Inventory', 'Visitor Management', 'Executive Overview', 'Supply Chain & Operations', 'Harvesting'];
        GROUP_ORDER.forEach(groupNm => {
          if (groups[groupNm] && groups[groupNm].length > 0) {
            config.push({
              key: groupKeys[groupNm],
              name: groupNm,
              icon: groupIcons[groupNm] || FolderPlus,
              isActive: groups[groupNm].some(sub => {
                if (sub.isSubFolder && sub.children) {
                  return sub.children.some(c => {
                    const baseRoot = c.path.replace(/\/dashboard$/, '');
                    return location.pathname === c.path || location.pathname === baseRoot || (c.path !== '/' && location.pathname.startsWith(c.path));
                  });
                }
                return location.pathname === sub.path || (sub.path !== '/' && location.pathname.startsWith(sub.path));
              }),
              subItems: groups[groupNm]
            });
          }
        });

        // Ensure Company Master ONLY contains core company/plant/dept/emp master screens
        if (groups['Company Master']) {
          groups['Company Master'] = groups['Company Master'].filter(
            item => !item.path.startsWith('/inventory') && item.path !== '/vendor-management' && item.path !== '/visitor-management' && item.path !== '/executive' && !item.path.startsWith('/procurement') && !item.path.startsWith('/asset-maintenance') && !item.path.startsWith('/dispatch-logistics') && !item.path.startsWith('/harvesting')
          );
        }

        // Ensure standalone never contains dedicated dropdown sub-items
        standalone = standalone.filter(item => !item.path.startsWith('/inventory') && item.path !== '/vendor-management' && !item.path.startsWith('/visitor-management') && !item.path.startsWith('/executive') && !item.path.startsWith('/procurement') && !item.path.startsWith('/asset-maintenance') && !item.path.startsWith('/dispatch-logistics') && !item.path.startsWith('/harvesting'));

        // Place Vendor Management directly above Daily Progress Report (DPR) / Public Holidays in standalone
        const hasVendorAccess = isAdmin || (allowedScreens.length === 0 && !empId) || allowedScreens.some(s =>
          s.screenCode === 'VENDOR_MANAGEMENT' && (s.viewFlg !== false)
        );
        if (hasVendorAccess) {
          const vendorItem = {
            name: "Vendor Management",
            path: "/vendor-management",
            icon: Briefcase,
            code: "VENDOR_MANAGEMENT"
          };
          const holidayIndex = standalone.findIndex(
            item =>
              item.code === 'PUBLIC_HOLIDAYS' ||
              item.path === '/public-holidays'
          );
          if (holidayIndex !== -1) {
            standalone.splice(holidayIndex, 0, vendorItem);
          } else {
            standalone.push(vendorItem);
          }
        }

        // Place Daily Progress Report (DPR) directly above Public Holidays in standalone
        const hasDPRAccess = isAdmin || (allowedScreens.length === 0 && !empId) || allowedScreens.some(s =>
          (s.screenCode === 'DPR_MANAGEMENT' || s.screenCode === 'DPR' || s.screenCode === 'DAILY_PROGRESS_REPORT') && (s.viewFlg !== false)
        );
        if (hasDPRAccess) {
          const dprItem = {
            name: "Daily Progress Report",
            path: "/dpr",
            icon: ClipboardList,
            code: "DPR_MANAGEMENT"
          };
          const targetIndex = standalone.findIndex(
            item =>
              item.code === 'PUBLIC_HOLIDAYS' ||
              item.path === '/public-holidays'
          );
          if (targetIndex !== -1) {
            standalone.splice(targetIndex, 0, dprItem);
          } else {
            standalone.push(dprItem);
          }
        }

        return { config, standalone };
      };

      // 1. Immediately apply cached permissions or fallback if available to prevent blank sidebar
      const cachedRaw = sessionStorage.getItem("userPermissions");
      let currentAllowed = [];
      if (cachedRaw) {
        try {
          const parsed = JSON.parse(cachedRaw);
          currentAllowed = (isAdmin ? parsed : parsed.filter(p => p.viewFlg));
        } catch (e) {
          console.warn("Error parsing cached permissions:", e);
        }
      }

      const { config, standalone } = buildMenuFromScreens(currentAllowed);
      setMenuItems(config);
      setSingleItems(standalone);
      setHasNoAccess(false);

      if (!empId) {
        if (currentAllowed.length === 0 && !isAdmin) {
          // If no empId and no cached perms, load default mapped items for seamless UI
          const defaultScreens = Object.keys(SCREEN_MAPPING).map(code => ({
            screenCode: code,
            screenNm: code,
            groupNm: ['ADMIN_DASHBOARD', 'COMPANY_CREATION', 'PLANT_CREATION', 'LAND_CREATION', 'DEPARTMENT_CREATION', 'DEPARTMENT_MAPPING', 'DESIGNATION_CREATION', 'EMPLOYEE_CREATION'].includes(code) ? 'Company Master' : ['PROJECT_CREATION', 'MILESTONE_CREATION', 'PROJECT_DASHBOARD', 'TASK_BOARD', 'GANTT_CHART', 'ALL_PROJECT_GANTT_CHART', 'ALL_PROJECT_GANTT'].includes(code) ? 'Project' : ['USER_DASHBOARD', 'MY_TASK', 'MY_PROJECTS', 'CALENDAR', 'USER_TASK_BOARD'].includes(code) ? 'User' : 'Standalone',
            viewFlg: true
          }));
          const { config, standalone } = buildMenuFromScreens(defaultScreens);
          setMenuItems(config);
          setSingleItems(standalone);
        }
        return;
      }

      try {
        const hasRbacRes = await fetch(`${apiBaseUrl}/api/rbac/employees/${empId}/has-rbac`, {
          headers: getAuthHeaders()
        }).catch(() => null);
        let hasRbac = false;
        if (hasRbacRes?.ok) {
          const rbacData = await hasRbacRes.json().catch(() => ({}));
          hasRbac = !!rbacData.hasRbac;
        }

        const permsRes = await fetch(`${apiBaseUrl}/api/rbac/employees/${empId}/permissions`, {
          headers: getAuthHeaders()
        }).catch(() => null);

        if (permsRes?.ok) {
          const permissions = await permsRes.json().catch(() => []);
          sessionStorage.setItem("userPermissions", JSON.stringify(permissions));

          let allowedScreens = isAdmin ? [...permissions] : (hasRbac ? permissions.filter(p => p.viewFlg) : [...permissions]);

          if (!isAdmin && allowedScreens.length === 0) {
            setHasNoAccess(true);
            setIsRouteForbidden(false);
            return;
          }

          setHasNoAccess(false);

          const { config, standalone } = buildMenuFromScreens(allowedScreens);
          setMenuItems(config);
          setSingleItems(standalone);
        }
      } catch (err) {
        console.error("Error loading sidebar menu:", err);
      }
    };

    loadSidebarMenu();
  }, [location.pathname]);

  useEffect(() => {
    if (menuItems.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpenDropdowns(prev => {
        const next = { ...prev };
        menuItems.forEach(item => {
          const hasActiveSub = item.subItems.some(sub => {
            if (sub.isSubFolder && sub.children) {
              return sub.children.some(c => location.pathname === c.path || (c.path !== '/' && location.pathname.startsWith(c.path)));
            }
            return location.pathname === sub.path || (sub.path !== '/' && location.pathname.startsWith(sub.path));
          });
          if (hasActiveSub) {
            next[item.key] = true;
          }
        });
        return next;
      });
    }

    if (location.pathname.startsWith('/visitor-management/gate-') || location.pathname === '/visitor-management/qr-verification') {
      setOpenSubDropdowns(prev => ({ ...prev, gateManagement: true }));
    } else if (
      location.pathname.startsWith('/visitor-management/security-') ||
      location.pathname.startsWith('/visitor-management/material-') ||
      location.pathname.startsWith('/visitor-management/safety-') ||
      location.pathname.startsWith('/visitor-management/access-')
    ) {
      setOpenSubDropdowns(prev => ({ ...prev, securityManagement: true }));
    } else if (
      location.pathname.startsWith('/visitor-management/live-') ||
      location.pathname.startsWith('/visitor-management/history') ||
      location.pathname.startsWith('/visitor-management/overdue-') ||
      location.pathname.startsWith('/visitor-management/configuration')
    ) {
      setOpenSubDropdowns(prev => ({ ...prev, visitorTracking: true }));
    }

    if (
      location.pathname.startsWith('/procurement') ||
      location.pathname.startsWith('/asset-maintenance') ||
      location.pathname.startsWith('/dispatch-logistics')
    ) {
      setOpenDropdowns(prev => ({ ...prev, supplyChain: true }));
    }

    if (location.pathname.startsWith('/procurement')) {
      setOpenSubDropdowns(prev => ({ ...prev, procurementManagement: true }));
    } else if (location.pathname.startsWith('/asset-maintenance')) {
      setOpenSubDropdowns(prev => ({ ...prev, assetMaintenance: true }));
    } else if (location.pathname.startsWith('/dispatch-logistics')) {
      setOpenSubDropdowns(prev => ({ ...prev, dispatchLogistics: true }));
    }

    if (location.pathname.startsWith('/harvesting')) {
      setOpenDropdowns(prev => ({ ...prev, harvesting: true }));
    }
  }, [location.pathname, menuItems]);

  useEffect(() => {
    if (isCollapsed) {
      document.body.classList.add("sidebar-collapsed");
      localStorage.setItem("sidebarCollapsed", "true");
    } else {
      document.body.classList.remove("sidebar-collapsed");
      localStorage.setItem("sidebarCollapsed", "false");
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleToggle = () => setIsMobileOpen(prev => !prev);
    window.addEventListener('toggleSidebar', handleToggle);
    return () => window.removeEventListener('toggleSidebar', handleToggle);
  }, []);

  const closeMobileSidebar = () => setIsMobileOpen(false);

  const handleNavigate = (path) => {
    navigate(path);
    closeMobileSidebar();
  };

  const toggleSubDropdown = (key, e) => {
    if (e) e.stopPropagation();
    setOpenSubDropdowns(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const toggleDropdown = (key) => {
    if (isCollapsed) {
      setIsCollapsed(false);
      setOpenDropdowns(prev => ({ ...prev, [key]: true }));
    } else {
      setOpenDropdowns(prev => ({
        ...prev,
        [key]: !prev[key]
      }));
    }
  };

  const handleCollapseToggle = () => {
    if (window.innerWidth <= 768) {
      setIsMobileOpen(false);
    } else {
      setIsCollapsed(prev => !prev);
    }
  };

  return (
    <>
      {isMobileOpen && <div className="sidebar-overlay" onClick={closeMobileSidebar}></div>}

      <div className={`sidebar ${isMobileOpen ? 'mobile-open' : ''} ${isCollapsed ? 'collapsed' : ''}`}>
        {/* Logo Section */}
        <div className="logo-section" style={{
          display: "flex",
          flexDirection: isCollapsed ? "column" : "row",
          alignItems: "center",
          justifyContent: isCollapsed ? "center" : "space-between",
          gap: isCollapsed ? "20px" : "10px",
          width: "100%",
          margin: 0,
          padding: isCollapsed ? "20px 8px 14px 8px" : "22px 16px 14px 16px",
          background: "#02153f",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          boxSizing: "border-box",
          flexShrink: 0
        }}>

          {isCollapsed ? (
            <button
              className="chatgpt-style-btn"
              onClick={handleCollapseToggle}
              data-tooltip="Open sidebar"
            >
              <div className="chatgpt-btn-logo">
                <img src="/sidebar_icon.svg" alt="Logo Icon" />
              </div>
              <div className="chatgpt-btn-icon">
                <PanelLeftOpen size={20} strokeWidth={1.5} color="#ffffff" />
              </div>
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '10px', padding: '0 4px' }}>
              <div className="logo-details"
                style={{
                  display: "flex",
                  flex: 1,
                  minWidth: 0,
                  justifyContent: "center",
                  alignItems: "center",
                  background: "#ffffff",
                  borderRadius: "14px",
                  padding: "2px",
                  boxShadow: "0 2px 10px rgba(0, 0, 0, 0.15)",
                  overflow: "hidden"
                }}>
                <img
                  src="/sidebar_logo.svg"
                  alt="Logo Banner"
                  style={{
                    width: "100%",
                    maxHeight: "54px",
                    objectFit: "contain",
                    padding: "2px 8px"
                  }}
                />
              </div>
              <button
                onClick={handleCollapseToggle}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  color: 'white',
                  padding: '10px',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}
                title="Close sidebar"
              >
                <PanelLeftClose size={20} strokeWidth={1.5} />
              </button>
            </div>
          )}

          <button
            className="sidebar-mobile-close-btn"
            onClick={closeMobileSidebar}
            title="Close Menu"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div
          className="sidebar-scrollable-content"
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
            overflowX: "hidden",
            padding: isCollapsed ? "10px 8px 20px 8px" : "14px 16px 20px 16px",
            boxSizing: "border-box"
          }}
        >
          <ul className="menu-list">
          {hasNoAccess ? (
            <li style={{
              padding: "20px 12px",
              textAlign: "center",
              backgroundColor: "rgba(239, 68, 68, 0.15)",
              borderRadius: "12px",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              margin: "12px 6px"
            }}>
              <div style={{
                width: "42px",
                height: "42px",
                borderRadius: "50%",
                backgroundColor: "#ef4444",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 10px auto",
                fontWeight: "700"
              }}>
                <Lock size={22} />
              </div>
              {!isCollapsed && (
                <>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "#ffffff", marginBottom: "4px" }}>
                    Access Denied
                  </div>
                  <div style={{ fontSize: "11px", color: "rgba(255, 255, 255, 0.75)", lineHeight: "1.4" }}>
                    No screen permissions assigned to your account
                  </div>
                </>
              )}
            </li>
          ) : (
            <>
              {menuItems.map((item) => (
                <li
                  key={item.key}
                  className={`dropdown-container ${(item.isActive || openDropdowns[item.key]) ? "active-dropdown" : ""}`}
                  title={isCollapsed ? item.name : undefined}
                >
                  <div
                    className="dropdown-header"
                    onClick={() => toggleDropdown(item.key)}
                  >
                    <div
                      className={`d-flex align-items-center ${isCollapsed ? "justify-content-center" : "gap-2"}`}
                      style={
                        isCollapsed
                          ? { minWidth: 0, width: "100%", justifyContent: "center", margin: 0, padding: 0 }
                          : { minWidth: 0, flex: 1, overflow: "hidden", marginRight: "6px" }
                      }
                    >
                      <item.icon size={20} className="sidebar-item-icon" style={{ flexShrink: 0 }} />
                      {!isCollapsed && (
                        <span
                          className="m-0"
                          style={{
                            fontSize: item.name.length > 18 ? "13.5px" : "15px",
                            lineHeight: "1.25",
                            whiteSpace: "normal",
                            wordBreak: "break-word"
                          }}
                        >
                          {item.name}
                        </span>
                      )}
                    </div>
                    {!isCollapsed && (
                      <span className="dropdown-arrow-icon" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginLeft: "auto" }}>
                        {openDropdowns[item.key] ? <ChevronDown size={18} style={{ flexShrink: 0 }} /> : <ChevronRight size={18} style={{ flexShrink: 0 }} />}
                      </span>
                    )}
                  </div>

                  {!isCollapsed && openDropdowns[item.key] && (
                    <ul className="submenu-list">
                      {item.subItems.map((sub, sIdx) => {
                        if (sub.isSubFolder) {
                          const isSubOpen = openSubDropdowns[sub.key] ?? false;
                          const isChildActive = sub.children?.some(c => {
                            const baseRoot = c.path.replace(/\/dashboard$/, '');
                            return location.pathname === c.path || (c.path.endsWith('/dashboard') && location.pathname === baseRoot);
                          });
                          return (
                            <li key={sIdx} className={`nested-subfolder-container ${isChildActive ? 'nested-active-parent' : ''}`}>
                              <div
                                className="nested-subfolder-header"
                                onClick={(e) => toggleSubDropdown(sub.key, e)}
                              >
                                <div className="d-flex align-items-center gap-2">
                                  <Folder size={14} className="nested-subfolder-icon" />
                                  <span>{sub.name}</span>
                                </div>
                                {isSubOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                              </div>
                              {isSubOpen && (
                                <ul className="nested-subfolder-list">
                                  {sub.children.map((child, cIdx) => {
                                    const baseRoot = child.path.replace(/\/dashboard$/, '');
                                    const isChildExactActive =
                                      location.pathname === child.path ||
                                      (child.path.endsWith('/dashboard') && location.pathname === baseRoot);
                                    return (
                                      <li
                                        key={cIdx}
                                        onClick={() => handleNavigate(child.path)}
                                        className={`nested-subfolder-item ${isChildExactActive ? "submenu-active" : ""}`}
                                      >
                                        <span>{child.name}</span>
                                        {child.badge && <span className="submenu-badge">{child.badge}</span>}
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </li>
                          );
                        }

                        if (sub.isHeader) {
                          return (
                            <li key={sIdx} className="submenu-category-header">
                              {sub.name}
                            </li>
                          );
                        }
                        const isSubActive =
                          location.pathname === sub.path ||
                          (sub.path !== '/' && location.pathname.startsWith(sub.path)) ||
                          (sub.path === '/inventory/dashboard' && location.pathname === '/inventory') ||
                          (sub.path === '/visitor-management/dashboard' && location.pathname === '/visitor-management') ||
                          (sub.path === '/harvesting/dashboard' && location.pathname === '/harvesting');
                        return (
                          <li
                            key={sIdx}
                            onClick={() => handleNavigate(sub.path)}
                            className={`${isSubActive ? "submenu-active" : ""} ${sub.isSubItem ? "submenu-child" : ""}`}
                          >
                            <span>{sub.name}</span>
                            {sub.badge && <span className="submenu-badge">{sub.badge}</span>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              ))}

              {singleItems.map((m, i) => {
                const isSingleActive =
                  location.pathname === m.path ||
                  (m.path !== "/" && location.pathname.startsWith(`${m.path}/`));
                return (
                  <li
                    key={m.code || m.path || i}
                    onClick={() => handleNavigate(m.path)}
                    className={isSingleActive ? "active-single" : ""}
                    title={isCollapsed ? m.name : undefined}
                  >
                    <m.icon size={20} className="sidebar-item-icon" style={{ flexShrink: 0 }} />
                    {!isCollapsed && <span>{m.name}</span>}
                  </li>
                );
              })}
            </>
          )}
        </ul>

        <div
          className="logout-button"
          onClick={() => setShowLogoutConfirm(true)}
          title={isCollapsed ? "Logout" : undefined}
        >
          <LogOut size={20} className="sidebar-item-icon" style={{ flexShrink: 0 }} />
          {!isCollapsed && <span>Logout</span>}
        </div>

        <div className="sidebar-bottom-logo" style={{
          display: "flex",
          justifyContent: isCollapsed ? "center" : "flex-start",
          alignItems: "center",
          padding: isCollapsed ? "16px 0 0 0" : "16px 12px 0 12px",
          marginTop: "auto",
          borderTop: "1px solid rgba(255, 255, 255, 0.1)",
          gap: "12px",
          width: "100%"
        }}>
          <img src="/logoat.png" alt="Bottom Logo" style={{ width: "40px", height: "40px", objectFit: "contain", opacity: 0.95 }} />
          {!isCollapsed && (
            <div className="bottom-logo-text-container" style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
              <span style={{
                fontSize: "14px",
                fontWeight: "700",
                color: "#ffffff",
                letterSpacing: "0.5px",
                lineHeight: "1.3"
              }}>
                atirath Holding
              </span>
              <span style={{
                fontSize: "11px",
                fontWeight: "500",
                color: "rgba(255, 255, 255, 0.6)",
                letterSpacing: "0.3px",
                lineHeight: "1.2"
              }}>
                India Limited
              </span>
            </div>
          )}
        </div>
        </div>
      </div>

      {/* Access Denied / Access Ledu Full Page Screen */}
      {(hasNoAccess || isRouteForbidden) && (
        <div style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          left: isCollapsed ? "80px" : "260px",
          backgroundColor: "#F8FAFC",
          zIndex: 999999,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px",
          textAlign: "center",
          transition: "left 0.3s ease",
          boxSizing: "border-box"
        }}>
          <div style={{
            width: "90px",
            height: "90px",
            borderRadius: "50%",
            backgroundColor: "#FEE2E2",
            color: "#EF4444",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "40px",
            marginBottom: "24px",
            boxShadow: "0 10px 15px -3px rgba(239, 68, 68, 0.2)",
            border: "2px solid #FCA5A5"
          }}>
            <Lock size={44} />
          </div>
          <h2 style={{ fontSize: "28px", fontWeight: "800", color: "#0F172A", marginBottom: "12px", letterSpacing: "-0.5px" }}>
            Access Denied
          </h2>
          <p style={{ fontSize: "16px", color: "#64748B", maxWidth: "520px", lineHeight: "1.6", marginBottom: "32px" }}>
            {hasNoAccess 
              ? "You do not have access permission to any screens in the system. Please contact your Administrator or Project Manager to assign screen access permissions." 
              : "You do not have permission to view this specific screen. Please contact your Administrator or Project Manager to request access."}
          </p>
          <button 
            onClick={() => setShowLogoutConfirm(true)}
            style={{
              backgroundColor: "#EF4444",
              color: "white",
              border: "none",
              padding: "12px 30px",
              borderRadius: "10px",
              fontWeight: "700",
              fontSize: "15px",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              boxShadow: "0 4px 12px rgba(239, 68, 68, 0.35)",
              transition: "all 0.2s ease"
            }}
          >
            <LogOut size={18} /> Logout Account
          </button>
        </div>
      )}

      {/* Logout Confirmation Alert Popup Modal */}
      {showLogoutConfirm && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          backgroundColor: "rgba(15, 23, 42, 0.6)",
          backdropFilter: "blur(4px)",
          zIndex: 9999999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div style={{
            backgroundColor: "#ffffff",
            borderRadius: "16px",
            padding: "28px 24px",
            maxWidth: "380px",
            width: "100%",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "16px",
            animation: "fadeIn 0.2s ease-out"
          }}>
            <div style={{
              width: "56px",
              height: "56px",
              borderRadius: "50%",
              backgroundColor: "#fee2e2",
              color: "#ef4444",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              <LogOut size={26} />
            </div>

            <div>
              <h3 style={{ fontSize: "18px", fontWeight: "700", color: "#0f172a", margin: "0 0 8px 0" }}>
                Confirm Logout
              </h3>
              <p style={{ fontSize: "14px", color: "#64748b", margin: 0, lineHeight: "1.5" }}>
                Are you sure you want to log out? You will need to log in again to access your account.
              </p>
            </div>

            <div style={{ display: "flex", gap: "12px", width: "100%", marginTop: "8px" }}>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                style={{
                  flex: 1,
                  padding: "10px 16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#475569",
                  fontWeight: "600",
                  fontSize: "14px",
                  cursor: "pointer",
                  transition: "all 0.15s ease"
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#f8fafc"}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#ffffff"}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowLogoutConfirm(false);
                  if (onLogout) onLogout();
                  closeMobileSidebar();
                }}
                style={{
                  flex: 1,
                  padding: "10px 16px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "#ef4444",
                  color: "#ffffff",
                  fontWeight: "600",
                  fontSize: "14px",
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(239, 68, 68, 0.25)",
                  transition: "all 0.15s ease"
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#dc2626"}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#ef4444"}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;