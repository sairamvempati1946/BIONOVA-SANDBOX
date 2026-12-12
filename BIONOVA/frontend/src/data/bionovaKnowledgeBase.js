/**
 * bionovaKnowledgeBase.js
 * Curated end-to-end guide & workflow knowledge base for BIONOVA 2.0.
 * Powers both the local instant guide and RAG context for the Spring Boot Gemini proxy.
 */
import { MODULE_TRANSLATIONS } from "./bionovaModuleTranslations";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", short: "EN" },
  { code: "hi", label: "हिंदी", short: "हिं" },
  { code: "te", label: "తెలుగు", short: "తె" }
];

export const UI_TRANSLATIONS = {
  en: {
    subtitle: "End-to-End Help",
    endToEndBtn: "End-to-End Flow",
    placeholder: "Ask how to use any BIONOVA module...",
    thinking: "Thinking...",
    workspace: "BIONOVA Workspace",
    welcome:
      "Hi! I'm **BioNova Guide**. Ask me how to use any module, what prerequisites are needed, or click **End-to-End Flow** to see the full workflow from Company Master to DPR.",
    endToEndPrompt: "Show me the end-to-end BIONOVA workflow",
    prereqLabel: "Prerequisites",
    stepsLabel: "Step-by-Step Guide",
    tipsLabel: "Tips",
    goToPrefix: "Go to",
    poweredBy: "Powered by BioNova Gemini AI"
  },
  hi: {
    subtitle: "एंड-टू-एंड सहायता",
    endToEndBtn: "एंड-टू-एंड फ्लो",
    placeholder: "किसी भी BIONOVA मॉड्यूल का उपयोग पूछें...",
    thinking: "सोच रहा हूँ...",
    workspace: "BIONOVA कार्यक्षेत्र",
    welcome:
      "नमस्ते! मैं **BioNova Guide** हूँ। मुझसे किसी भी मॉड्यूल का उपयोग, उसकी आवश्यक शर्तें पूछें, या Company Master से DPR तक का पूरा वर्कफ़्लो देखने के लिए **एंड-टू-एंड फ्लो** पर क्लिक करें।",
    endToEndPrompt: "मुझे BIONOVA का पूरा एंड-टू-एंड वर्कफ़्लो दिखाएं",
    prereqLabel: "आवश्यक शर्तें (Prerequisites)",
    stepsLabel: "चरण-दर-चरण मार्गदर्शिका",
    tipsLabel: "सुझाव",
    goToPrefix: "खोलें:",
    poweredBy: "BioNova Gemini AI द्वारा संचालित"
  },
  te: {
    subtitle: "ఎండ్-టు-ఎండ్ సహాయం",
    endToEndBtn: "ఎండ్-టు-ఎండ్ ఫ్లో",
    placeholder: "ఏదైనా BIONOVA మాడ్యూల్ గురించి అడగండి...",
    thinking: "ఆలోచిస్తున్నాను...",
    workspace: "BIONOVA వర్క్‌స్పేస్",
    welcome:
      "నమస్కారం! నేను **BioNova Guide**. ఏదైనా మాడ్యూల్ ఎలా ఉపయోగించాలో, దానికి ముందుగా ఏమి అవసరమో అడగండి లేదా Company Master నుండి DPR వరకు పూర్తి వర్క్‌ఫ్లో చూడటానికి **ఎండ్-టు-ఎండ్ ఫ్లో** పై క్లిక్ చేయండి.",
    endToEndPrompt: "BIONOVA పూర్తి ఎండ్-टू-ఎండ్ వర్క్‌ఫ్లో చూపించు",
    prereqLabel: "ముందస్తు అవసరాలు (Prerequisites)",
    stepsLabel: "దశలవారీ మార్గదర్శి",
    tipsLabel: "సూచనలు",
    goToPrefix: "తెరవండి:",
    poweredBy: "BioNova Gemini AI ద్వారా"
  }
};

export const END_TO_END_FLOWS = [
  {
    id: "flow-org-setup",
    title: "1. Organization & Master Setup Flow",
    description: "Set up your legal entity, bioenergy plants, land parcels, departments, roles, and employees.",
    steps: [
      { label: "Company Master", route: "/company-creation", note: "Create your legal entity (Company Code, Name, State, Working Days)." },
      { label: "Plant Master", route: "/plant-creation", note: "Register CBG/Bio-Fertilizer plants linked to the Company & geo-location." },
      { label: "Agri-Land Allocation", route: "/agriland-allocation", note: "Map leased/owned farmland parcels (Survey No, Acres, Dates) to each Plant." },
      { label: "Department Master", route: "/department-creation", note: "Define core departments (Engineering, Operations, HSE, Procurement)." },
      { label: "Department Mapping", route: "/department-mapping", note: "Link Departments to specific Companies and Plants." },
      { label: "Designation Master", route: "/designation-creation", note: "Create job titles (Site Engineer, Plant Manager, Security)." },
      { label: "Employee Master", route: "/employee-creation", note: "Onboard Internal/External employees and assign Plant, Dept, and Designation." },
      { label: "Assign Access Control", route: "/assign-access", note: "Grant screen-level View/Create/Edit/Delete permissions or Role Templates." }
    ]
  },
  {
    id: "flow-project-dpr",
    title: "2. Project Execution to DPR Flow",
    description: "Plan projects, break down milestones/tasks, track execution, and log Daily Progress Reports.",
    steps: [
      { label: "Project Creation", route: "/project-creation", note: "Create a project (Draft or Live), assign Company/Plant/Dept, dates, and priority." },
      { label: "Project Access", route: "/project-access", note: "Grant team members project-level permissions and assign approvers." },
      { label: "Milestone Creation", route: "/milestone-creation", note: "Break the project into scheduled milestones and deliverables." },
      { label: "Task Board / My Tasks", route: "/task-board", note: "Track tasks across Not Started -> In Progress -> Under Review -> Closed." },
      { label: "All Project Gantt", route: "/all-project-gantt-chart", note: "Monitor timelines, baseline variance, and export progress CSV." },
      { label: "Daily Progress Report (DPR)", route: "/dpr", note: "Log daily BOQ quantities, manpower, machinery, materials, HSE notes, and submit for PM approval." }
    ]
  },
  {
    id: "flow-supply-chain",
    title: "3. Procurement, Inventory & Harvesting Flow",
    description: "Manage vendors, purchase requisitions/orders, stock weighbridge, harvesting, and fleet dispatch.",
    steps: [
      { label: "Vendor Management", route: "/vendor-management", note: "Onboard and verify multi-tier suppliers." },
      { label: "Procurement & PO", route: "/procurement", note: "Raise PR -> Approve -> Issue Purchase Order -> Record Inward Delivery (GRN)." },
      { label: "Inventory & Weighbridge", route: "/inventory/dashboard", note: "Track Agri-Feedstock, Civil BOM, Fasteners, Piping, Warranties, and Gross/Tare weights." },
      { label: "Biomass Harvesting", route: "/harvesting", note: "Schedule harvest cycles, plantation parcels, fleet units, and silage bunkers." },
      { label: "Asset Maintenance (CMMS)", route: "/asset-maintenance", note: "Register machinery, schedule preventive maintenance, and log breakdowns." },
      { label: "Fleet & Dispatch Logistics", route: "/dispatch-logistics", note: "Generate trip sheets, assign drivers, log weighbridge slips, and track cold-chain." }
    ]
  },
  {
    id: "flow-visitor-security",
    title: "4. Visitor & Gate Security Flow",
    description: "Control plant perimeter entry, HSE safety inductions, vehicles, and inward/outward materials.",
    steps: [
      { label: "Visit Request & Approval", route: "/visitor-management/request", note: "Submit pre-visit request and approve/reject in Visitor Approval." },
      { label: "Visitor Registration", route: "/visitor-management/registration", note: "Register walk-in or approved visitors and issue a Gate Pass." },
      { label: "Gate Check-In & Safety", route: "/visitor-management/gate-checkin", note: "Check visitors in at the gate and verify PPE/HSE Safety Clearance." },
      { label: "Live Inside & Check-Out", route: "/visitor-management/live-tracking", note: "Monitor who is currently inside the plant and record Gate Check-Out." }
    ]
  }
];

export const BIONOVA_MODULES = [
  {
    id: "admin-dashboard",
    title: "Admin Dashboard",
    route: "/dashboard",
    screenCode: "ADMIN_DASHBOARD",
    category: "Dashboards",
    summary: "Executive operational snapshot of total plants, projects, employees, active tasks, and module summaries.",
    prerequisites: ["Logged in with Admin or ADMIN_DASHBOARD permission"],
    steps: [
      "Review top KPI cards (Total Plants, Total Projects, Total Employees, Active Tasks).",
      "Inspect Project Status, Milestone Progress, and Task Status charts.",
      "Scroll to Enterprise Operations & Module Dashboards to jump directly into Inventory, Procurement, Visitors, or DPR."
    ],
    tips: ["Click any module summary card to open that module directly."],
    keywords: ["dashboard", "admin", "kpi", "overview", "home", "summary"]
  },
  {
    id: "pm-dashboard",
    title: "Project Manager Dashboard",
    route: "/pm-dashboard",
    screenCode: "PROJECT_DASHBOARD",
    category: "Dashboards",
    summary: "Tracks ongoing projects, overall progress %, delayed projects, milestones, and high-priority tasks.",
    prerequisites: ["At least one Live project created"],
    steps: [
      "Use the Project filter dropdown to inspect all projects or a specific project.",
      "Monitor Delayed Milestones, Upcoming Milestones, and High Priority Tasks tables.",
      "Use quick actions to jump to Project Creation, Milestone Creation, or All Project Gantt."
    ],
    tips: ["Review Delayed Projects daily before approving DPRs."],
    keywords: ["pm dashboard", "project manager", "delayed", "progress", "milestones"]
  },
  {
    id: "user-dashboard",
    title: "User Dashboard",
    route: "/user-dashboard",
    screenCode: "USER_DASHBOARD",
    category: "Dashboards",
    summary: "Personal workspace showing your assigned tasks, project participation, and upcoming deadlines.",
    prerequisites: ["Employee account with USER_DASHBOARD permission"],
    steps: [
      "Review your open, in-progress, and overdue task counts.",
      "Click quick links to open My Tasks or My Projects."
    ],
    tips: ["Check My Tasks daily to update progress and log comments."],
    keywords: ["user dashboard", "my dashboard", "personal", "home"]
  },
  {
    id: "company-master",
    title: "Company Master",
    route: "/company-creation",
    screenCode: "COMPANY_CREATION",
    category: "Organization Setup",
    summary: "Step 1 of BIONOVA setup: register legal companies/holding entities.",
    prerequisites: ["None — this is the starting point of organization setup."],
    steps: [
      "Click '+ Add New Company'.",
      "Fill required fields marked with * (Company Code, Company Name, State, Working Days Per Week, Contact details).",
      "Click Save. Once created, you can link Plants and Departments to this company."
    ],
    tips: ["Always set up the Company first before creating Plants or Department Mappings."],
    keywords: ["company", "organization", "entity", "cmp", "create company"]
  },
  {
    id: "plant-master",
    title: "Plant Master",
    route: "/plant-creation",
    screenCode: "PLANT_CREATION",
    category: "Organization Setup",
    summary: "Register bioenergy/CBG plants and facilities under a Company.",
    prerequisites: ["At least one Company created in Company Master"],
    steps: [
      "Click '+ Add New Plant'.",
      "Select the parent Company Reference and State.",
      "Enter Plant Code, Plant Name, Capacity, and Geo-location (e.g., '17.438574 N').",
      "Save the plant so it becomes available in Agri-Land, Employees, Inventory, and DPR."
    ],
    tips: ["Users scoped to a specific plant will only see data belonging to that plant."],
    keywords: ["plant", "factory", "facility", "cbg", "plt", "create plant"]
  },
  {
    id: "land-master",
    title: "Agri-Land Allocation",
    route: "/agriland-allocation",
    screenCode: "LAND_CREATION",
    category: "Organization Setup",
    summary: "Allocate agricultural land parcels and lease details to a Plant for biomass feedstock.",
    prerequisites: ["At least one Plant created in Plant Master"],
    steps: [
      "Click '+ Add New Land'.",
      "Select the target Plant, enter Survey Number, Village, Mandal, Area (Acres), and Lease Start/End Dates.",
      "Upload land photos if available and click Save."
    ],
    tips: ["Ensure Lease End Date is after Lease Start Date."],
    keywords: ["land", "agri", "parcel", "lease", "survey", "acres"]
  },
  {
    id: "department-master",
    title: "Department Master",
    route: "/department-creation",
    screenCode: "DEPARTMENT_CREATION",
    category: "Organization Setup",
    summary: "Create organizational departments (e.g., Civil Engineering, Operations, HSE).",
    prerequisites: ["None"],
    steps: [
      "Click '+ Add New Department'.",
      "Enter Department Code and Department Name (letters/numbers/spaces).",
      "Save, then link the department to a Company & Plant in Department Mapping."
    ],
    tips: ["Avoid special characters in Department Name."],
    keywords: ["department", "dept", "create department"]
  },
  {
    id: "department-mapping",
    title: "Department Mapping",
    route: "/department-mapping",
    screenCode: "DEPARTMENT_MAPPING",
    category: "Organization Setup",
    summary: "Map Departments to specific Companies and Plants so employees can be assigned accurately.",
    prerequisites: ["Company, Plant, and Department created"],
    steps: [
      "Click '+ Add Department Mapping'.",
      "Select Company -> Plant -> Department.",
      "Save the mapping."
    ],
    tips: ["An employee can only pick departments mapped to their selected Plant."],
    keywords: ["mapping", "department mapping", "link department"]
  },
  {
    id: "designation-master",
    title: "Designation Master",
    route: "/designation-creation",
    screenCode: "DESIGNATION_CREATION",
    category: "Organization Setup",
    summary: "Define employee job titles/designations used across Employee Master and RBAC.",
    prerequisites: ["None"],
    steps: [
      "Click '+ Add New Designation'.",
      "Enter Designation Code, Name, and optional description, then Save."
    ],
    tips: ["Create designations before onboarding employees."],
    keywords: ["designation", "role", "job title", "desg"]
  },
  {
    id: "employee-master",
    title: "Employee Master",
    route: "/employee-creation",
    screenCode: "EMPLOYEE_CREATION",
    category: "Organization Setup",
    summary: "Onboard Internal and External employees and assign them to a Company, Plant, Department, and Designation.",
    prerequisites: ["Company, Plant, Department Mapping, and Designation"],
    steps: [
      "Switch between 'Internal Employees' and 'External Employees' tabs as needed.",
      "Click '+ Add New Employee', enter Name, valid Email, Phone, and select Working For (Company or Plant).",
      "Select Plant, mapped Department, Designation, and Active status, then Save."
    ],
    tips: ["After creating an employee, grant them module permissions in Assign Access Control."],
    keywords: ["employee", "staff", "user", "onboard", "emp", "external"]
  },
  {
    id: "assign-access",
    title: "Assign Access Control",
    route: "/assign-access",
    screenCode: "ASSIGN_ACCESS",
    category: "Access Control",
    summary: "Manage screen-level RBAC permissions (View, Create, Edit, Delete) via Direct Assign or Role Templates.",
    prerequisites: ["Employees created in Employee Master"],
    steps: [
      "Choose 'Direct Assign' (pick employees) or 'Assign via Template' (Admin, PM, Inventory Manager, Security, User).",
      "Select screens and toggle View / Create / Edit / Delete permissions.",
      "Review the Summary step and Save."
    ],
    tips: ["Use Role Templates to onboard new employees consistently in seconds."],
    keywords: ["access", "rbac", "permissions", "template", "assign access", "rights"]
  },
  {
    id: "project-access",
    title: "Project Access Control",
    route: "/project-access",
    screenCode: "PROJECT_ACCESS",
    category: "Access Control",
    summary: "Grant employee-level permissions and approver roles for individual projects.",
    prerequisites: ["Projects and Employees created"],
    steps: [
      "Locate a project in Grid or List view and click 'Manage Access'.",
      "Switch between Permission, Employee, and Screen tabs.",
      "Click 'Edit Permissions' to toggle access or approver flags, then Save."
    ],
    tips: ["Users must be granted Project Access to see private project tasks."],
    keywords: ["project access", "approver", "manage access"]
  },
  {
    id: "project-creation",
    title: "Project Creation",
    route: "/project-creation",
    screenCode: "PROJECT_CREATION",
    category: "Project Management",
    summary: "Create and manage bioenergy construction/expansion projects (Draft, Live, Hold, Closed).",
    prerequisites: ["Company, Plant, and Department Mapping"],
    steps: [
      "Click '+ Add New Project'.",
      "Enter Project Name, Priority, Description, Objective, Deliverables, and select Company/Plant + Department.",
      "Pick Tentative Start/End Dates using the calendar picker and Save as Draft or Live."
    ],
    tips: ["Only Live/Closed projects appear in Project List; Draft projects stay in Project Creation until published."],
    keywords: ["project", "create project", "prj", "draft", "live"]
  },
  {
    id: "milestone-creation",
    title: "Milestone Creation",
    route: "/milestone-creation",
    screenCode: "MILESTONE_CREATION",
    category: "Project Management",
    summary: "Define key project milestones, durations, and target dates.",
    prerequisites: ["Project created in Project Creation"],
    steps: [
      "Click '+ New Milestone'.",
      "Select the Project, enter Milestone Title, Duration, and Start Date, then click Next Step.",
      "Review dependencies/details and Save."
    ],
    tips: ["Milestones feed directly into the All Project Gantt Chart and PM Dashboard."],
    keywords: ["milestone", "phase", "deliverable", "create milestone"]
  },
  {
    id: "project-list",
    title: "Project List & Details",
    route: "/project-list",
    screenCode: "MY_PROJECTS",
    category: "Project Management",
    summary: "View active/closed projects and drill into Overview, Milestones, Change Logs, Forecasting, and Gantt.",
    prerequisites: ["At least one Live or Closed project"],
    steps: [
      "Search or filter projects on /project-list (or /projects for My Projects).",
      "Click Actions -> 'View Project Details' to inspect Overview, Milestones, Change Logs, Forecasting, and Project Gantt."
    ],
    tips: ["Use Project Forecasting to spot schedule slippage early."],
    keywords: ["project list", "my projects", "project details", "forecasting", "change logs"]
  },
  {
    id: "gantt-chart",
    title: "All Project Gantt Chart",
    route: "/all-project-gantt-chart",
    screenCode: "ALL_PROJECT_GANTT_CHART",
    category: "Project Management",
    summary: "Interactive multi-project timeline with zoom, baseline comparison, filters, and CSV export.",
    prerequisites: ["Projects with Milestones/Tasks"],
    steps: [
      "Adjust Zoom (e.g., 100% / 110%) and toggle Baseline comparison to see planned vs. actual dates.",
      "Use Filters to focus on specific projects or statuses.",
      "Click Export to download gantt_chart.csv."
    ],
    tips: ["Toggle Baseline to quickly highlight delayed milestones."],
    keywords: ["gantt", "timeline", "schedule", "baseline", "export"]
  },
  {
    id: "task-boards",
    title: "Task Board & My Tasks",
    route: "/my-tasks",
    screenCode: "MY_TASK",
    category: "Task Management",
    summary: "Manage project tasks across Kanban boards (/task-board, /user-task-board) and detailed task lists (/my-tasks).",
    prerequisites: ["Tasks assigned under a Project/Milestone"],
    steps: [
      "Open My Tasks (/my-tasks) or Task Board (/task-board or /user-task-board).",
      "Filter by Project, Priority, or Status (Not Started, In Progress, Under Review, Closed).",
      "Open a task to update completion %, post comments, or upload attachments."
    ],
    tips: ["External collaborators can view/update shared tasks via /external-task/:token."],
    keywords: ["task", "my tasks", "task board", "kanban", "status", "attachment"]
  },
  {
    id: "assignment",
    title: "Individual Assignment",
    route: "/assignment",
    screenCode: "INDIVIDUAL_TASK",
    category: "Task Management",
    summary: "Assign ad-hoc individual tasks outside project milestones and configure Go-Live dates.",
    prerequisites: ["Employees in Employee Master"],
    steps: [
      "Click '+ Assign New Task', enter Title, Priority, Assigned To employee, and Start/Due Dates.",
      "Click Assign -> configure Go-Live Calendar -> Preview Task Dates -> Confirm Go Live.",
      "Track tasks under 'My Assignments' and 'Assigned by Me' tabs."
    ],
    tips: ["Verify Start Date is populated before clicking Assign."],
    keywords: ["assignment", "individual task", "assign task", "go live"]
  },
  {
    id: "calendar-holidays",
    title: "Calendar & Public Holidays",
    route: "/calendar",
    screenCode: "CALENDAR",
    category: "Planning",
    summary: "View project tasks, milestones, and public holidays on Month/Week/Day calendars.",
    prerequisites: ["Tasks/Milestones or Holidays configured"],
    steps: [
      "In Calendar (/calendar), switch Month/Week/Day and toggle Task/Milestone/Overdue filters.",
      "In Public Holidays (/public-holidays), click '+ Add Holiday' or click a calendar date in the current year to add/edit/delete company holidays."
    ],
    tips: ["Public holidays are excluded when calculating project working days."],
    keywords: ["calendar", "holiday", "public holiday", "due", "schedule"]
  },
  {
    id: "executive",
    title: "Executive C-Suite Overview",
    route: "/executive",
    screenCode: "EXECUTIVE_MODULE",
    category: "Executive",
    summary: "9 C-Suite submodules: Cockpit, Expansion Pipeline, Budget Variance, Revenue, Compliance & ESG, Treasury, Escrow, Alerts, and CapEx Analytics.",
    prerequisites: ["EXECUTIVE_MODULE permission"],
    steps: [
      "Start at /executive for portfolio KPIs, or open any submodule from the Executive Overview sidebar group.",
      "Use site/status filters and '+ Add' modals to log pipeline projects, cost centers, revenue invoices, regulatory licenses, or escrow accounts.",
      "In /executive/alerts, broadcast or resolve critical executive alerts."
    ],
    tips: ["Track CapEx variance and ESG compliance deadlines weekly."],
    keywords: ["executive", "c-suite", "cockpit", "pipeline", "budget", "revenue", "esg", "treasury", "escrow", "capex"]
  },
  {
    id: "inventory",
    title: "Inventory & Weighbridge",
    route: "/inventory/dashboard",
    screenCode: "INVENTORY_MANAGEMENT",
    category: "Inventory",
    summary: "Manage Agri-Feedstock, Civil BOM, Fasteners, Piping (P&ID), Equipment Warranties, Expiry Alerts, and Warehouse Weighbridge.",
    prerequisites: ["Plant Master configured; INVENTORY_MANAGEMENT permission"],
    steps: [
      "Open /inventory/dashboard for stock overview, or pick a category (agri-stock, civil-bom, fasteners, piping).",
      "Click '+ Add' to register SKUs with batch no, reorder threshold, unit cost, and expiry date.",
      "Use 'Adjust Stock (+/-)' for inward/outward updates, and monitor /inventory/alerts for <30d/<60d expiries.",
      "In /inventory/weightbridge, log Truck Gross Weigh-In, record Tare Weigh-Out, and export CSV."
    ],
    tips: ["Keep reorder thresholds updated so low-stock alerts trigger before feedstock runs out."],
    keywords: ["inventory", "stock", "sku", "agri", "bom", "fasteners", "piping", "warranty", "expiry", "weighbridge", "weightbridge"]
  },
  {
    id: "vendor-management",
    title: "Vendor Management",
    route: "/vendor-management",
    screenCode: "VENDOR_MANAGEMENT",
    category: "Supply Chain",
    summary: "Multi-tier supplier directory for onboarding, categorizing, and auditing vendors.",
    prerequisites: ["VENDOR_MANAGEMENT or INVENTORY/PROCUREMENT permission"],
    steps: [
      "Search or filter existing suppliers by tier/category.",
      "Click '+ Onboard Vendor' to add supplier GST/contact/bank/material details and Save."
    ],
    tips: ["Approved vendors automatically become selectable in Procurement Purchase Orders."],
    keywords: ["vendor", "supplier", "multi-tier"]
  },
  {
    id: "procurement",
    title: "Procurement & PO",
    route: "/procurement",
    screenCode: "PROCUREMENT_MANAGEMENT",
    category: "Supply Chain",
    summary: "End-to-end purchasing: Requisitions (PR) -> Purchase Orders (PO) -> Vendors -> Inward Deliveries (GRN).",
    prerequisites: ["Plant and Vendor configured"],
    steps: [
      "Raise a Purchase Requisition in /procurement/requisitions.",
      "Generate a Purchase Order in /procurement/pos linked to an approved supplier.",
      "Log physical receipt against the PO in /procurement/deliveries (GRN)."
    ],
    tips: ["Always match GRN quantities against the Weighbridge slip."],
    keywords: ["procurement", "po", "purchase order", "requisition", "pr", "grn", "delivery"]
  },
  {
    id: "asset-maintenance",
    title: "Asset Maintenance (CMMS)",
    route: "/asset-maintenance",
    screenCode: "ASSET_MAINTENANCE",
    category: "Supply Chain",
    summary: "Register plant machinery, schedule preventive maintenance (PM), log breakdowns, and track servicing costs.",
    prerequisites: ["Plant Master configured"],
    steps: [
      "Register machinery in /asset-maintenance/assets.",
      "Create recurring Preventive Maintenance schedules in /asset-maintenance/schedules.",
      "Log unplanned breakdowns in /asset-maintenance/incidents and record repair costs in /asset-maintenance/costs."
    ],
    tips: ["Track breakdown frequency to plan spare parts in Piping & Fasteners inventory."],
    keywords: ["asset", "maintenance", "cmms", "machinery", "breakdown", "pm schedule", "servicing"]
  },
  {
    id: "dispatch-logistics",
    title: "Fleet & Dispatch Logistics",
    route: "/dispatch-logistics",
    screenCode: "FLEET_DISPATCH",
    category: "Supply Chain",
    summary: "Manage outbound/inbound trip sheets, drivers, weighbridge slips, routes, and cold-chain temperature logs.",
    prerequisites: ["Fleet/Drivers configured"],
    steps: [
      "Register drivers in /dispatch-logistics/drivers and corridors in /dispatch-logistics/routes.",
      "Generate trip sheets in /dispatch-logistics/trips and record weighbridge slips.",
      "Log transit temperature readings in /dispatch-logistics/temperature."
    ],
    tips: ["Review cold-chain excursions on the Dispatch Dashboard."],
    keywords: ["dispatch", "fleet", "logistics", "trip", "driver", "route", "temperature"]
  },
  {
    id: "harvesting",
    title: "Biomass Harvesting",
    route: "/harvesting",
    screenCode: "HARVESTING_MANAGEMENT",
    category: "Field Operations",
    summary: "Manage harvest cycles/batches, contracted plantation parcels, harvesting fleet, and silage bunkers.",
    prerequisites: ["Agri-Land / Plant configured"],
    steps: [
      "Add contracted blocks in /harvesting/plantation-parcels.",
      "Register harvesters/tractors in /harvesting/machinery-fleet and storage in /harvesting/silage-bunkers.",
      "Schedule harvest cuts in /harvesting/harvest-cycles and export CSV reports."
    ],
    tips: ["Monitor moisture % on harvest batches before bunker storage."],
    keywords: ["harvest", "harvesting", "silage", "bunker", "parcel", "crop", "biomass"]
  },
  {
    id: "visitor-management",
    title: "Visitor & Gate Security",
    route: "/visitor-management/dashboard",
    screenCode: "VISITOR_MANAGEMENT",
    category: "Security",
    summary: "19 submodules covering Visitor Registration, Visit Requests, Approvals, Gate Check-In/Out, Vehicles, Material In/Out, Safety Clearance, Zone Access, Live Tracking, and Blacklist Config.",
    prerequisites: ["VISITOR_MANAGEMENT permission"],
    steps: [
      "Pre-visits: submit in /visitor-management/request -> approve in /visitor-management/approvals.",
      "Walk-ins: register in /visitor-management/registration to issue a Gate Pass.",
      "Check visitors in (/gate-checkin), verify PPE (/safety-clearance), track live (/live-tracking), and check out (/gate-checkout).",
      "Log commercial vehicles (/security-vehicles) and material inward/outward (/material-inward, /material-outward)."
    ],
    tips: ["Configure max pass hours, overdue alerts, and blacklist rules in /visitor-management/configuration."],
    keywords: ["visitor", "gate", "security", "checkin", "checkout", "pass", "vehicle", "material", "safety", "ppe", "blacklist"]
  },
  {
    id: "dpr",
    title: "Daily Progress Report (DPR)",
    route: "/dpr",
    screenCode: "DPR_MANAGEMENT",
    category: "Field Reporting",
    summary: "Log daily site execution (BOQ activities, manpower, machinery, materials, HSE/hindrances, tomorrow's plan) and submit for PM approval.",
    prerequisites: ["Plant/Project configured"],
    steps: [
      "Open /dpr and click 'Create DPR' (or '+ Create Today's DPR').",
      "Fill Section A (Date, Project/Plant, Shift, Reporting Site Engineer, Contractor, Weather).",
      "Add BOQ Activity rows (Total Scope, Today Qty), Manpower, Machinery, Materials, and HSE notes.",
      "Click 'Save Draft' to continue later, or 'Submit for PM Approval' to send for review.",
      "PMs can Approve, Return for edits, or Reject from the DPR Register; export anytime via 'Export CSV'."
    ],
    tips: ["Click 'How DPR Works' on /dpr for an inline 4-step workflow guide."],
    keywords: ["dpr", "daily progress report", "boq", "manpower", "shift", "weather", "approval", "site engineer"]
  }
];

export function findModuleByRoute(pathname = "") {
  const path = pathname.toLowerCase();
  if (!path || path === "/") return null;

  // Exact match first, then prefix match (longest route first)
  const sorted = [...BIONOVA_MODULES].sort((a, b) => b.route.length - a.route.length);
  const exact = sorted.find(m => path === m.route);
  if (exact) return exact;

  if (path.startsWith("/inventory")) return BIONOVA_MODULES.find(m => m.id === "inventory");
  if (path.startsWith("/executive")) return BIONOVA_MODULES.find(m => m.id === "executive");
  if (path.startsWith("/visitor-management")) return BIONOVA_MODULES.find(m => m.id === "visitor-management");
  if (path.startsWith("/procurement")) return BIONOVA_MODULES.find(m => m.id === "procurement");
  if (path.startsWith("/asset-maintenance")) return BIONOVA_MODULES.find(m => m.id === "asset-maintenance");
  if (path.startsWith("/dispatch-logistics")) return BIONOVA_MODULES.find(m => m.id === "dispatch-logistics");
  if (path.startsWith("/harvesting")) return BIONOVA_MODULES.find(m => m.id === "harvesting");
  if (path.startsWith("/dpr")) return BIONOVA_MODULES.find(m => m.id === "dpr");
  if (path.startsWith("/project-details") || path.startsWith("/projects") || path.startsWith("/project-list")) {
    return BIONOVA_MODULES.find(m => m.id === "project-list");
  }

  return sorted.find(m => path.startsWith(m.route)) || null;
}

export function searchKnowledgeBase(query = "", pathname = "") {
  const q = query.toLowerCase().trim();
  const currentMod = findModuleByRoute(pathname);
  if (!q) {
    return currentMod ? [currentMod] : BIONOVA_MODULES.slice(0, 4);
  }

  const tokens = q.split(/\s+/).filter(t => t.length > 2);
  const scored = BIONOVA_MODULES.map(mod => {
    let score = 0;
    const haystack = `${mod.title} ${mod.summary} ${mod.category} ${mod.keywords.join(" ")} ${mod.steps.join(" ")}`.toLowerCase();

    if (mod.title.toLowerCase().includes(q)) score += 12;
    mod.keywords.forEach(kw => {
      if (q.includes(kw)) score += 8;
    });
    tokens.forEach(t => {
      if (haystack.includes(t)) score += 2;
    });
    if (currentMod && currentMod.id === mod.id && (q.includes("this") || q.includes("here") || q.includes("current") || q.includes("how"))) {
      score += 6;
    }
    return { mod, score };
  })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(item => item.mod);

  return scored;
}

export function getSuggestedPrompts(pathname = "", language = "en") {
  const currentMod = findModuleByRoute(pathname);

  if (language === "hi") {
    const baseHi = [
      "मुझे BIONOVA का पूरा एंड-टू-एंड वर्कफ़्लो दिखाएं",
      "Company -> Plant -> Employee कैसे सेटअप करें?"
    ];
    if (!currentMod) return baseHi;
    return [
      `${currentMod.title} का उपयोग कैसे करें?`,
      `${currentMod.title} से पहले क्या आवश्यक है?`,
      ...baseHi
    ];
  }

  if (language === "te") {
    const baseTe = [
      "BIONOVA పూర్తి ఎండ్-టు-ఎండ్ వర్క్‌ఫ్లో చూపించు",
      "Company -> Plant -> Employee ఎలా సెటప్ చేయాలి?"
    ];
    if (!currentMod) return baseTe;
    return [
      `${currentMod.title} ఎలా ఉపయోగించాలి?`,
      `${currentMod.title} కంటే ముందు ఏమి అవసరం?`,
      ...baseTe
    ];
  }

  const base = [
    "Show me the end-to-end BIONOVA workflow",
    "How do I set up Company -> Plant -> Employee?"
  ];
  if (!currentMod) return base;

  return [
    `How do I use ${currentMod.title}?`,
    `What is required before ${currentMod.title}?`,
    ...base
  ];
}

const LOCALIZED_FLOW_HEADERS = {
  hi: {
    intro: "यहाँ पूरा **एंड-टू-एंड BIONOVA 2.0 गाइड** है:",
    flows: [
      {
        title: "1. संगठन और मास्टर सेटअप फ़्लो (Organization Setup)",
        steps: [
          "1. **Company Master** — अपनी कंपनी (Company Code, Name, State, Working Days) बनाएं।",
          "2. **Plant Master** — कंपनी से जुड़े CBG/Bio-Fertilizer प्लांट रजिस्टर करें।",
          "3. **Agri-Land Allocation** — प्लांट के लिए कृषि भूमि (Survey No, Acres, Lease Dates) आवंटित करें।",
          "4. **Department & Mapping** — विभाग बनाएं और उन्हें कंपनी व प्लांट से मैप करें।",
          "5. **Designation & Employee Master** — पद बनाएं और कर्मचारियों को प्लांट/विभाग असाइन करें।",
          "6. **Assign Access Control** — कर्मचारियों को स्क्रीन-स्तरीय अनुमतियाँ (View/Create/Edit/Delete) दें।"
        ]
      },
      {
        title: "2. प्रोजेक्ट निष्पादन से DPR फ़्लो (Project -> DPR)",
        steps: [
          "1. **Project Creation** — प्रोजेक्ट बनाएं (Draft या Live), कंपनी/प्लांट व तिथियाँ चुनें।",
          "2. **Project Access** — टीम सदस्यों को प्रोजेक्ट अनुमति और अप्रूवर असाइन करें।",
          "3. **Milestone & Task Board** — माइलस्टोन बनाएं और कार्यों की प्रगति ट्रैक करें।",
          "4. **Daily Progress Report (DPR)** — दैनिक BOQ मात्रा, मैनपावर, मशीनरी, सामग्री और HSE नोट्स भरें और PM अप्रूवल के लिए भेजें।"
        ]
      },
      {
        title: "3. सप्लाई चेन, इन्वेंटरी और हार्वेस्टिंग फ़्लो",
        steps: [
          "1. **Vendor Management & Procurement** — सप्लायर जोड़ें -> PR -> PO -> GRN डिलीवरी दर्ज करें।",
          "2. **Inventory & Weighbridge** — स्टॉक, BOM, स्पेयर्स, एक्सपायरी अलर्ट और ट्रक वजन (Gross/Tare) ट्रैक करें।",
          "3. **Harvesting, Assets & Dispatch** — हार्वेस्ट साइकिल, मशीनरी रखरखाव और डिस्पैच ट्रिप्स प्रबंधित करें।"
        ]
      },
      {
        title: "4. विज़िटर और गेट सुरक्षा फ़्लो",
        steps: [
          "1. **Visit Request & Approval** — विज़िट अनुरोध सबमिट और अप्रूव करें।",
          "2. **Registration, Gate Check-In & Safety** — गेट पास जारी करें, PPE सुरक्षा क्लियरेंस और लाइव ट्रैकिंग के बाद Check-Out दर्ज करें।"
        ]
      }
    ]
  },
  te: {
    intro: "పూర్తి **ఎండ్-టు-ఎండ్ BIONOVA 2.0 గైడ్** ఇక్కడ ఉంది:",
    flows: [
      {
        title: "1. సంస్థ & మాస్టర్ సెటప్ ఫ్లో (Organization Setup)",
        steps: [
          "1. **Company Master** — మీ కంపెనీని (Company Code, Name, State, Working Days) సృష్టించండి.",
          "2. **Plant Master** — కంపెనీకి అనుసంధానంగా CBG/Bio-Fertilizer ప్లాంట్లను నమోదు చేయండి.",
          "3. **Agri-Land Allocation** — ప్లాంట్ కోసం వ్యవసాయ భూమిని (Survey No, Acres, Lease Dates) కేటాయించండి.",
          "4. **Department & Mapping** — విభాగాలను సృష్టించి, వాటిని కంపెనీ & ప్లాంట్‌కు మ్యాప్ చేయండి.",
          "5. **Designation & Employee Master** — హోదాలను సృష్టించి ఉద్యోగులను ప్లాంట్/విభాగానికి కేటాయించండి.",
          "6. **Assign Access Control** — ఉద్యోగులకు స్క్రీన్ అనుమతులు (View/Create/Edit/Delete) ఇవ్వండి."
        ]
      },
      {
        title: "2. ప్రాజెక్ట్ అమలు నుండి DPR ఫ్లో (Project -> DPR)",
        steps: [
          "1. **Project Creation** — ప్రాజెక్ట్ (Draft లేదా Live) సృష్టించి కంపెనీ/ప్లాంట్ మరియు తేదీలను ఎంచుకోండి.",
          "2. **Project Access** — టీమ్ సభ్యులకు ప్రాజెక్ట్ అనుమతులు & అప్రూవర్‌లను కేటాయించండి.",
          "3. **Milestone & Task Board** — మైల్‌స్టోన్‌లను సృష్టించి టాస్క్ పురోగతిని ట్రాక్ చేయండి.",
          "4. **Daily Progress Report (DPR)** — రోజువారీ BOQ పరిమాణం, మ్యాన్‌పవర్, మెషినరీ, మెటీరియల్స్ మరియు HSE వివరాలను నమోదు చేసి PM అప్రూవల్ కోసం పంపండి."
        ]
      },
      {
        title: "3. సప్లై చైన్, ఇన్వెంటరీ & హార్వెస్టింగ్ ఫ్లో",
        steps: [
          "1. **Vendor Management & Procurement** — సప్లయర్లను జోడించండి -> PR -> PO -> GRN డెలివరీని నమోదు చేయండి.",
          "2. **Inventory & Weighbridge** — స్టాక్, BOM, ఎక్స్‌పైరీ అలర్ట్స్ మరియు ట్రక్ బరువు (Gross/Tare) ట్రాక్ చేయండి.",
          "3. **Harvesting, Assets & Dispatch** — హార్వెస్ట్ సైకిల్స్, మెషినరీ నిర్వహణ మరియు డిస్పాచ్ ట్రిప్‌లను నిర్వహించండి."
        ]
      },
      {
        title: "4. విజిటర్ & గేట్ సెక్యూరిటీ ఫ్లో",
        steps: [
          "1. **Visit Request & Approval** — విజిట్ అభ్యర్థనను సమర్పించి ఆమోదించండి.",
          "2. **Registration, Gate Check-In & Safety** — గేట్ పాస్ జారీ చేయండి, PPE భద్రతా క్లియరెన్స్ మరియు లైవ్ ట్రాకింగ్ తర్వాత Check-Out నమోదు చేయండి."
        ]
      }
    ]
  }
};

function getLocalizedModule(mod, language = "en") {
  if (!mod) return null;
  if (language === "en") return mod;
  const tr = MODULE_TRANSLATIONS[mod.id]?.[language];
  if (!tr) return mod;
  return {
    ...mod,
    category: tr.category || mod.category,
    summary: tr.summary || mod.summary,
    prerequisites: tr.prerequisites || mod.prerequisites,
    steps: tr.steps || mod.steps,
    tips: tr.tips || mod.tips
  };
}

export function getLocalAssistantReply(query, { pathname = "", canViewScreen = () => true, language = "en" } = {}) {
  const q = (query || "").toLowerCase().trim();
  const currentMod = findModuleByRoute(pathname);
  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en;

  // 1. End-to-end overview requests
  if (
    q.includes("end to end") ||
    q.includes("end-to-end") ||
    q.includes("workflow") ||
    q.includes("order") ||
    q.includes("start") ||
    q.includes("how bionova works") ||
    q.includes("full flow") ||
    q.includes("वर्कफ़्लो") ||
    q.includes("एंड-टू-एंड") ||
    q.includes("వర్క్‌ఫ్లో") ||
    q.includes("ఎండ్-టు-ఎండ్")
  ) {
    const actions = [
      { label: `${t.goToPrefix} Company Master`, route: "/company-creation", screenCode: "COMPANY_CREATION" },
      { label: `${t.goToPrefix} Project Creation`, route: "/project-creation", screenCode: "PROJECT_CREATION" },
      { label: `${t.goToPrefix} Inventory`, route: "/inventory/dashboard", screenCode: "INVENTORY_MANAGEMENT" },
      { label: `${t.goToPrefix} DPR`, route: "/dpr", screenCode: "DPR_MANAGEMENT" }
    ].filter(a => canViewScreen(a.screenCode));

    if (language === "hi" || language === "te") {
      const loc = LOCALIZED_FLOW_HEADERS[language];
      const text = `${loc.intro}\n\n${loc.flows.map(f => `**${f.title}**\n${f.steps.join("\n")}`).join("\n\n")}`;
      return { text, actions, source: "knowledge-base" };
    }

    const flowLines = END_TO_END_FLOWS.map(flow => {
      const stepsText = flow.steps.map((s, idx) => `  ${idx + 1}. **${s.label}** — ${s.note}`).join("\n");
      return `**${flow.title}**\n${flow.description}\n${stepsText}`;
    }).join("\n\n");

    return {
      text: `Here is the complete **End-to-End BIONOVA 2.0 Guide**:\n\n${flowLines}`,
      actions,
      source: "knowledge-base"
    };
  }

  // 2. Prerequisites question for current module
  if (currentMod && (q.includes("before") || q.includes("prerequisite") || q.includes("required") || q.includes("पहले") || q.includes("ముందు") || q.includes("आवश्यक") || q.includes("అవసరం"))) {
    const locMod = getLocalizedModule(currentMod, language);
    const prereqs = locMod.prerequisites.map(p => `• ${p}`).join("\n");
    const actions = canViewScreen(locMod.screenCode)
      ? [{ label: `${t.goToPrefix} ${locMod.title}`, route: locMod.route, screenCode: locMod.screenCode }]
      : [];
    return {
      text: `**${t.prereqLabel} — ${locMod.title}:**\n${prereqs}\n\n**${t.tipsLabel}:** ${locMod.tips[0] || ""}`,
      actions,
      source: "knowledge-base"
    };
  }

  // 3. Search matching modules
  const matches = searchKnowledgeBase(q, pathname);
  if (matches.length > 0) {
    const primary = getLocalizedModule(matches[0], language);
    const stepsText = primary.steps.map((s, i) => `${i + 1}. ${s}`).join("\n");
    const prereqs = primary.prerequisites.join("; ");
    const tips = primary.tips.length ? `\n\n**${t.tipsLabel}:**\n${primary.tips.map(tp => `• ${tp}`).join("\n")}` : "";

    const actions = matches
      .filter(m => canViewScreen(m.screenCode))
      .map(m => ({
        label: `${t.goToPrefix} ${m.title}`,
        route: m.route,
        screenCode: m.screenCode
      }));

    return {
      text: `**${primary.title}** (${primary.category})\n${primary.summary}\n\n**${t.prereqLabel}:** ${prereqs}\n\n**${t.stepsLabel}:**\n${stepsText}${tips}`,
      actions,
      source: "knowledge-base"
    };
  }

  // 4. Fallback help
  const fallbackActions = [
    { label: `${t.goToPrefix} Company Master`, route: "/company-creation", screenCode: "COMPANY_CREATION" },
    { label: `${t.goToPrefix} Project Creation`, route: "/project-creation", screenCode: "PROJECT_CREATION" },
    { label: `${t.goToPrefix} DPR`, route: "/dpr", screenCode: "DPR_MANAGEMENT" }
  ].filter(a => canViewScreen(a.screenCode));

  if (language === "hi") {
    return {
      text: `मैं **BIONOVA 2.0** के किसी भी मॉड्यूल में आपकी मदद कर सकता हूँ—**Company Master** से लेकर **Projects, Inventory, Procurement, Harvesting, Visitor Security और DPR** तक।\n\nयह पूछकर देखें:\n• *"मुझे BIONOVA का पूरा एंड-टू-एंड वर्कफ़्लो दिखाएं"*\n• *"Company Master और Plant कैसे बनाएं?"*\n• *"DPR कैसे भरें और सबमिट करें?"*`,
      actions: fallbackActions,
      source: "knowledge-base"
    };
  }

  if (language === "te") {
    return {
      text: `**BIONOVA 2.0** లోని ఏ మాడ్యూల్‌లోనైనా నేను మీకు సహాయం చేయగలను—**Company Master** నుండి **Projects, Inventory, Procurement, Harvesting, Visitor Security మరియు DPR** వరకు.\n\nఇలా అడగండి:\n• *"BIONOVA పూర్తి ఎండ్-టు-ఎండ్ వర్క్‌ఫ్లో చూపించు"*\n• *"Company Master మరియు Plant ఎలా సృష్టించాలి?"*\n• *"DPR ఎలా నింపాలి మరియు సమర్పించాలి?"*`,
      actions: fallbackActions,
      source: "knowledge-base"
    };
  }

  return {
    text: `I can guide you step-by-step through any **BIONOVA 2.0** module—from **Company Master** and **Plant Setup** to **Projects, Inventory, Procurement, Harvesting, Visitor Security, and DPR**.\n\nTry asking:\n• *"Show me the end-to-end BIONOVA workflow"*\n• *"How do I create a Plant and map Departments?"*\n• *"How do I submit a Daily Progress Report (DPR)?"*`,
    actions: fallbackActions,
    source: "knowledge-base"
  };
}
