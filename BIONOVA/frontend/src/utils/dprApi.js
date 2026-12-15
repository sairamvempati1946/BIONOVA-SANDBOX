// ==========================================================================
// dprApi.js - Centralized API & Local Persistence Service for DPR Module
// ==========================================================================
import { apiGet, apiPost, apiPut, apiDelete } from "./api";
import { getMachineryAssets, getVehicleTripSheets, getDrivers, getDispatchRoutes } from "./supplyChainApi";
import { getHarvestFleet } from "./harvestingApi";
import { fetchActivePlants } from "./plantContext";

const STORAGE_KEY = "bionova_dpr_records_v1";

const getLocal = (key, defaultVal = []) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultVal;
  } catch {
    return defaultVal;
  }
};

const setLocal = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn("Unable to save DPR data locally:", e);
  }
};

const INITIAL_DPRS = [];

export async function getDPRProjectOptions() {
  const names = new Set();
  try {
    const [projectsRes, draftsRes, plantsRes] = await Promise.all([
      // Live projects endpoint ("/api/projects" does not exist — it 404'd
      // and silently yielded no project options, BN-QA-271).
      apiGet("/api/project-live").catch(() => []),
      apiGet("/api/project-drafts").catch(() => []),
      fetchActivePlants().catch(() => [])
    ]);
    if (Array.isArray(plantsRes)) {
      plantsRes.forEach(pl => {
        const label = pl.pltNm || pl.plantNm || pl.plantName || pl.plant_name || pl.plt_name || pl.name;
        if (label) names.add(label);
      });
    }
    if (Array.isArray(projectsRes)) {
      projectsRes.forEach(p => {
        const label = p.prjNm || p.projectName || p.name;
        if (label) names.add(label);
      });
    }
    if (Array.isArray(draftsRes)) {
      draftsRes.forEach(p => {
        const label = p.prjNm || p.projectName || p.name;
        if (label) names.add(label);
      });
    }
  } catch {
    // ignore errors cleanly
  }
  return Array.from(names);
}

export async function getDPREquipmentOptions() {
  const machinerySet = new Set();
  const fleetSet = new Set();
  const vehicleSet = new Set();

  try {
    const [assetsRes, tripsRes, driversRes, routesRes, fleetRes] = await Promise.all([
      getMachineryAssets().catch(() => []),
      getVehicleTripSheets().catch(() => []),
      getDrivers().catch(() => []),
      getDispatchRoutes().catch(() => []),
      getHarvestFleet().catch(() => [])
    ]);

    if (Array.isArray(assetsRes)) {
      assetsRes.forEach(a => {
        const name = (a.name || a.assetName || a.machineName || "").trim();
        if (!name) return;
        const code = (a.assetCode || a.asset_code || "").trim();
        machinerySet.add(code ? `${name} (${code})` : name);
      });
    }

    if (Array.isArray(tripsRes)) {
      tripsRes.forEach(t => {
        const v = (t.assignedVehicle || t.vehicleNo || "").trim();
        if (v) vehicleSet.add(v);
      });
    }

    if (Array.isArray(driversRes)) {
      driversRes.forEach(d => {
        const v = (d.assignedVehicle || d.vehicleNo || "").trim();
        if (v) vehicleSet.add(v);
      });
    }

    if (Array.isArray(routesRes)) {
      routesRes.forEach(r => {
        const v = (r.assignedVehicle || r.vehicleNo || "").trim();
        if (v) vehicleSet.add(v);
      });
    }

    if (Array.isArray(fleetRes)) {
      fleetRes.forEach(f => {
        const label = (f.machine || f.name || "").trim();
        if (label) fleetSet.add(label);
      });
    }
  } catch {
    // fallback safely to local sources
  }

  return {
    machinery: Array.from(machinerySet),
    fleet: Array.from(fleetSet),
    vehicles: Array.from(vehicleSet)
  };
}

const normalizeDPRRecord = (r) => ({
  ...r,
  activities: Array.isArray(r?.activities) ? r.activities : [],
  manpower: Array.isArray(r?.manpower) ? r.manpower : [],
  equipment: Array.isArray(r?.equipment) ? r.equipment : [],
  materials: Array.isArray(r?.materials) ? r.materials : [],
  photos: Array.isArray(r?.photos) ? r.photos : [],
  auditTrail: Array.isArray(r?.auditTrail) ? r.auditTrail : [],
  hse: r?.hse && typeof r.hse === "object" ? r.hse : {
    toolboxTalk: true,
    ppeCompliancePercent: 100,
    incidentsCount: 0,
    nearMissCount: 0,
    hindranceCategory: "None",
    lostHours: 0,
    remarks: ""
  }
});

export async function getDPRRecords() {
  try {
    const res = await apiGet("/api/dpr");
    if (res && Array.isArray(res)) {
      const normalized = res.map(normalizeDPRRecord);
      setLocal(STORAGE_KEY, normalized);
      return normalized;
    }
  } catch {
    // API-first fallback: serve the last known-good local cache instead of
    // an empty list (which made failed saves look like vanished records).
  }
  return getLocal(STORAGE_KEY, []).map(normalizeDPRRecord);
}

function mergeLocalRecord(saved) {
  const current = getLocal(STORAGE_KEY, []);
  const normalized = normalizeDPRRecord(saved);
  const exists = current.some(r => r.id === normalized.id);
  const updated = exists
    ? current.map(r => (r.id === normalized.id ? normalized : r))
    : [normalized, ...current];
  setLocal(STORAGE_KEY, updated);
  return normalized;
}

export async function saveDPRRecord(record, mode = "Draft", actorName = "Site Engineer") {
  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  const nextStatus = mode === "Submit" ? "Pending Approval" : "Draft";
  const isUpdate = Boolean(record.id) && String(record.id).startsWith("DPR-");

  const auditEntry = {
    step: mode === "Submit" ? "Submitted" : isUpdate ? "Draft Updated" : "Created",
    by: actorName,
    at: nowStr,
    note:
      mode === "Submit"
        ? "Submitted to PM for review & approval"
        : "Saved as editable draft"
  };

  const payload = {
    ...record,
    // Server assigns the DPR id authoritatively on POST (monotonic counter);
    // never mint ids client-side from list length (reused after deletes).
    id: isUpdate ? record.id : "",
    status: nextStatus,
    submittedAt: mode === "Submit" ? nowStr : record.submittedAt || "",
    auditTrail: [...(record.auditTrail || []), auditEntry]
  };

  // API-first: only cache/return the record after the backend persists it.
  // Errors propagate so callers keep the form open with the real message.
  const saved = isUpdate
    ? await apiPut(`/api/dpr/${payload.id}`, payload)
    : await apiPost("/api/dpr", payload);
  if (!saved) throw new Error("Failed to save DPR record to the database. Please try again.");
  return mergeLocalRecord(saved);
}

export async function updateDPRApproval(dprId, decision, remarks, actorName = "Project Manager") {
  const isApprove = decision === "Approved";
  const isReject = decision === "Rejected";
  // API-first (errors propagate); adopt the authoritative server record.
  const saved = await apiPut(`/api/dpr/${dprId}/${isApprove ? "approve" : isReject ? "reject" : "return"}`, {
    remarks,
    actorName
  });
  if (!saved) throw new Error("Failed to update DPR approval on the server. Please try again.");
  return mergeLocalRecord(saved);
}

export async function deleteDPRRecord(dprId) {
  await apiDelete(`/api/dpr/${dprId}`);
  const current = getLocal(STORAGE_KEY, []);
  setLocal(STORAGE_KEY, current.filter(item => item.id !== dprId));
  return true;
}
