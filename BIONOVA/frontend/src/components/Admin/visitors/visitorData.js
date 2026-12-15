// ==========================================================================
// BioNova Visitor Management - Centralized Live Data Service (Zero Dummy Data)
// ==========================================================================
import { apiGet, apiPost, apiPut, apiDelete } from "../../../utils/api";

export const STORAGE_KEYS = {
  VISITORS: "bionova_visitors_log_v4",
  REQUESTS: "bionova_visit_requests_v4",
  APPOINTMENTS: "bionova_appointments_v4",
  VEHICLES: "bionova_vehicles_log_v4",
  MATERIAL_INWARD: "bionova_material_inward_v4",
  MATERIAL_OUTWARD: "bionova_material_outward_v4",
  SAFETY_CLEARANCE: "bionova_safety_clearance_v4",
  ZONE_ACCESS: "bionova_zone_access_v4",
  CONFIG: "bionova_visitor_config_v4"
};

// All static dummy data completely removed. Zero initial dummy records.
export const INITIAL_VISITORS = [];
export const INITIAL_REQUESTS = [];
export const INITIAL_APPOINTMENTS = [];
export const INITIAL_VEHICLES = [];
export const INITIAL_INWARD = [];
export const INITIAL_OUTWARD = [];
export const INITIAL_SAFETY = [];

// Clean up any legacy dummy data from browser storage on load
export function isDummyRecord(item) {
  if (!item) return false;
  const str = typeof item === "string" ? item : JSON.stringify(item);
  return (
    str.includes("Murthy") ||
    str.includes("Mahesh Chandra") ||
    str.includes("Arvind Reddy") ||
    str.includes("Vikram Malhotra") ||
    str.includes("G. Venkatesh") ||
    str.includes("Priya Deshmukh") ||
    str.includes("Devi Prasad") ||
    str.includes("Anand Verma") ||
    str.includes("Amitabh Sen") ||
    str.includes("Ritu Singhal") ||
    str.includes("Mohan Das") ||
    str.includes("GP-2026-0814") ||
    str.includes("GP-2026-0815") ||
    str.includes("GP-2026-0816") ||
    str.includes("GP-2026-0817") ||
    str.includes("GP-2026-0818") ||
    str.includes("GP-2026-0819") ||
    str.includes("VR-2026-010") ||
    str.includes("APT-2026-44") ||
    str.includes("MI-2026-04") ||
    str.includes("MO-2026-019") ||
    str.includes("MO-2026-020") ||
    str.includes("SC-2026-09") ||
    str.includes("TS 08 UB 7712") ||
    str.includes("TS 09 EA 4401") ||
    str.includes("TS 07 HK 9081") ||
    str.includes("TS 09 AB 1234") ||
    str.includes("Pressmud Sugar Mill") ||
    str.includes("Novozymes") ||
    str.includes("Digital Fluke") ||
    str.includes("Thermax Clean") ||
    str.includes("Coromandel Agrotech") ||
    str.includes("TUV Rheinland") ||
    str.includes("IGL Commercial") ||
    str.includes("Sri Lakshmi Transports")
  );
}

try {
  const legacyPrefixes = [
    "bionova_visitors",
    "bionova_visit_",
    "bionova_appointment",
    "bionova_vehicle",
    "bionova_material",
    "bionova_safety",
    "bionova_zone",
    "bionova_weightbridge"
  ];
  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && legacyPrefixes.some(p => k.startsWith(p)) && !k.endsWith("_v4")) {
      keysToRemove.push(k);
    }
  }
  keysToRemove.forEach(k => localStorage.removeItem(k));
} catch (e) {}

export const INITIAL_ZONES = [
  {
    id: "Z1",
    code: "ZONE-ADM",
    name: "Administrative Building & Reception",
    riskLevel: "Low Risk",
    color: "#10b981",
    description: "Offices, meeting rooms, cafeteria, and main reception area.",
    ppeMandatory: ["Normal Footwear"]
  },
  {
    id: "Z2",
    code: "ZONE-WGB",
    name: "Weighbridge & Feedstock Unloading Yard",
    riskLevel: "Medium Risk",
    color: "#f59e0b",
    description: "Heavy trucks, biomass tipping, front-loader operations.",
    ppeMandatory: ["Hard Hat", "Hi-Vis Vest", "Safety Shoes"]
  },
  {
    id: "Z3",
    code: "ZONE-DIG",
    name: "Anaerobic Digesters & Digestate Area",
    riskLevel: "High Risk (Gas & Confined Space)",
    color: "#f97316",
    description: "Biological digestion tanks, slurry pumps, primary biogas generation dome.",
    ppeMandatory: ["Hard Hat", "Hi-Vis Vest", "Safety Shoes", "Multi-Gas Detector Badge"]
  },
  {
    id: "Z4",
    code: "ZONE-GAS",
    name: "Gas Scrubbing, Upgradation & ATEX Compression",
    riskLevel: "Critical Risk (Explosive Atmosphere - Zone 1)",
    color: "#ef4444",
    description: "H2S biological scrubbers, PSA gas enrichment, 250-bar compressors.",
    ppeMandatory: ["Hard Hat", "Anti-static Attire", "Safety Shoes", "Personal H2S & LEL Detector"]
  },
  {
    id: "Z5",
    code: "ZONE-CAS",
    name: "CBG Cascade Filling Bay",
    riskLevel: "Critical Risk (Flammable Gas Under Pressure)",
    color: "#dc2626",
    description: "Gas bottling manifolds, high pressure cascade trailer parking.",
    ppeMandatory: ["Hard Hat", "Flame-Resistant Overall", "Safety Shoes"]
  }
];

export const INITIAL_CONFIG = {
  plantName: "BioNova Biogas Complex",
  maxPassDurationHours: 8,
  gateOpeningTime: "06:00 AM",
  gateClosingTime: "10:00 PM",
  autoOverdueThresholdMinutes: 30,
  requireGovtId: true,
  requireSafetyInduction: true,
  requireHostApprovalForVendors: true,
  blacklistedVisitors: []
};

const ENDPOINT_MAP = {
  [STORAGE_KEYS.VISITORS]: "/api/visitors/records",
  [STORAGE_KEYS.REQUESTS]: "/api/visitors/requests",
  [STORAGE_KEYS.APPOINTMENTS]: "/api/visitors/appointments",
  [STORAGE_KEYS.VEHICLES]: "/api/visitors/vehicles",
  [STORAGE_KEYS.MATERIAL_INWARD]: "/api/visitors/material-inward",
  [STORAGE_KEYS.MATERIAL_OUTWARD]: "/api/visitors/material-outward",
  [STORAGE_KEYS.SAFETY_CLEARANCE]: "/api/visitors/safety-clearances",
  [STORAGE_KEYS.CONFIG]: "/api/visitors/config"
};

export function getStoredData(key, fallback = []) {
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    const parsed = JSON.parse(item);
    if (!Array.isArray(parsed)) return parsed || fallback;
    
    // Purge ANY dummy item strictly
    const cleanList = parsed.filter(entry => !isDummyRecord(entry));
    if (cleanList.length !== parsed.length) {
      localStorage.setItem(key, JSON.stringify(cleanList));
    }
    return cleanList;
  } catch (e) {
    return fallback;
  }
}

const _lastSavedMap = {};

export function saveStoredData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent("bionova_visitor_updated", { detail: { key, data } }));
  } catch (e) {
    console.warn(`Failed to save storage item ${key}:`, e);
  }

  // Automatic live database sync
  try {
    const endpoint = ENDPOINT_MAP[key];
    if (endpoint) {
      if (key === STORAGE_KEYS.CONFIG && data && typeof data === 'object' && !Array.isArray(data)) {
        // Refetch after PUT completes so a racing GET fired by the update
        // event cannot overwrite the just-saved config (incl. blacklist).
        apiPut(endpoint, data)
          .then(() => fetchLiveVisitorData(key).catch(() => {}))
          .catch(() => {});
      } else if (Array.isArray(data)) {
        // Guard: if this key was never seeded by a live fetch, _lastSavedMap
        // is empty and the length heuristic would POST every cached record
        // as a new duplicate (deep-link/refresh landing before any fetch).
        // Seed from the current snapshot WITHOUT syncing instead.
        if (_lastSavedMap[key] === undefined) {
          _lastSavedMap[key] = JSON.parse(JSON.stringify(data));
          return;
        }
        const prev = _lastSavedMap[key] || [];
        if (data.length > prev.length) {
          // New items added (usually at the front or appended)
          const newItems = data.filter(item => !prev.some(p => (p.id && item.id && p.id === item.id)));
          const itemsToPost = newItems.length > 0 ? newItems : [data[0]];
          itemsToPost.forEach(item => {
            if (item) {
              const payload = { ...item };
              if (typeof payload.id !== "number") {
                delete payload.id;
              }
              apiPost(endpoint, payload).then(() => {
                fetchLiveVisitorData(key).catch(() => {});
              }).catch(err => console.warn(`DB create failed for ${key}:`, err));
            }
          });
        } else if (data.length < prev.length) {
          // Item(s) removed — sync deletions to backend
          const deletedItems = prev.filter(p => p.id && !data.some(d => d.id === p.id));
          deletedItems.forEach(item => {
            if (typeof item.id === 'number') {
              apiDelete(`${endpoint}/${item.id}`).then(() => {
                fetchLiveVisitorData(key).catch(() => {});
              }).catch(err => console.warn(`DB delete failed for ${key}:`, err));
            }
          });
        } else if (data.length === prev.length) {
          // Items were updated: PUT every changed persisted (numeric-id)
          // item, matched by id (not array index, which breaks on reorder).
          // String-id phantom items cannot be PUT — skip them rather than
          // POSTing duplicates.
          const prevById = new Map(prev.filter(p => p && p.id != null).map(p => [String(p.id), p]));
          data.forEach(item => {
            if (!item || typeof item.id !== 'number') return;
            const before = prevById.get(String(item.id));
            if (before && JSON.stringify(item) !== JSON.stringify(before)) {
              apiPut(`${endpoint}/${item.id}`, item).then(() => {
                fetchLiveVisitorData(key).catch(() => {});
              }).catch(err => console.warn(`DB update failed for ${key}:`, err));
            }
          });
        }
        _lastSavedMap[key] = JSON.parse(JSON.stringify(data));
      }
    }
  } catch (err) {
    console.warn(`Visitor data DB sync error for ${key}:`, err);
  }
}

export async function fetchLiveVisitorData(key) {
  const endpoint = ENDPOINT_MAP[key];
  if (!endpoint) return null;
  try {
    const remoteData = await apiGet(endpoint);
    if (remoteData !== null && remoteData !== undefined) {
      const normalized = Array.isArray(remoteData)
        ? remoteData.filter(entry => !isDummyRecord(entry))
        : remoteData;
      localStorage.setItem(key, JSON.stringify(normalized));
      if (Array.isArray(normalized)) {
        _lastSavedMap[key] = JSON.parse(JSON.stringify(normalized));
      }
      window.dispatchEvent(new CustomEvent("bionova_visitor_updated", { detail: { key, data: normalized, fromRemote: true } }));
      return normalized;
    }
  } catch (err) {
    console.warn(`Live fetch failed for ${key}:`, err);
  }
  return null;
}

async function fetchVisitorList(endpoint, storageKey, plantLocation = "") {
  const query = plantLocation ? `?plantLocation=${encodeURIComponent(plantLocation)}` : "";
  const list = await apiGet(`${endpoint}${query}`);
  const cleanList = Array.isArray(list)
    ? [...list].filter(entry => !isDummyRecord(entry)).sort((a, b) => (b.id || 0) - (a.id || 0))
    : [];
  try {
    localStorage.setItem(storageKey, JSON.stringify(cleanList));
    _lastSavedMap[storageKey] = JSON.parse(JSON.stringify(cleanList));
  } catch (e) {}
  return cleanList;
}

async function createVisitorEntity(endpoint, storageKey, payload) {
  const created = await apiPost(endpoint, payload);
  const current = await fetchVisitorList(endpoint, storageKey).catch(() => null);
  if (Array.isArray(current)) {
    window.dispatchEvent(new CustomEvent("bionova_visitor_updated", { detail: { key: storageKey, data: current, fromRemote: true } }));
  }
  return created;
}

async function updateVisitorEntity(endpoint, storageKey, id, payload) {
  const updated = await apiPut(`${endpoint}/${id}`, payload);
  const current = await fetchVisitorList(endpoint, storageKey).catch(() => null);
  if (Array.isArray(current)) {
    window.dispatchEvent(new CustomEvent("bionova_visitor_updated", { detail: { key: storageKey, data: current, fromRemote: true } }));
  }
  return updated;
}

export function apiGetVisitorVehicles(plantLocation = "") {
  return fetchVisitorList("/api/visitors/vehicles", STORAGE_KEYS.VEHICLES, plantLocation);
}

export function apiCreateVisitorVehicle(vehicle) {
  return createVisitorEntity("/api/visitors/vehicles", STORAGE_KEYS.VEHICLES, vehicle);
}

export function apiUpdateVisitorVehicle(id, vehicle) {
  return updateVisitorEntity("/api/visitors/vehicles", STORAGE_KEYS.VEHICLES, id, vehicle);
}

export function apiGetMaterialInward(plantLocation = "") {
  return fetchVisitorList("/api/visitors/material-inward", STORAGE_KEYS.MATERIAL_INWARD, plantLocation);
}

export function apiCreateMaterialInward(record) {
  return createVisitorEntity("/api/visitors/material-inward", STORAGE_KEYS.MATERIAL_INWARD, record);
}

export function apiGetMaterialOutward(plantLocation = "") {
  return fetchVisitorList("/api/visitors/material-outward", STORAGE_KEYS.MATERIAL_OUTWARD, plantLocation);
}

export function apiCreateMaterialOutward(record) {
  return createVisitorEntity("/api/visitors/material-outward", STORAGE_KEYS.MATERIAL_OUTWARD, record);
}

export function apiGetSafetyClearances(plantLocation = "") {
  return fetchVisitorList("/api/visitors/safety-clearances", STORAGE_KEYS.SAFETY_CLEARANCE, plantLocation);
}

export function apiCreateSafetyClearance(record) {
  return createVisitorEntity("/api/visitors/safety-clearances", STORAGE_KEYS.SAFETY_CLEARANCE, record);
}

export function apiCreateVisitorRequest(record) {
  return createVisitorEntity("/api/visitors/requests", STORAGE_KEYS.REQUESTS, record);
}

export async function apiUpdateRequestStatus(id, status, reason = "") {
  const query = `?status=${encodeURIComponent(status)}${reason ? `&reason=${encodeURIComponent(reason)}` : ""}`;
  const res = await apiPut(`/api/visitors/requests/${id}/status${query}`, {});
  await fetchLiveVisitorData(STORAGE_KEYS.REQUESTS);
  return res;
}

export function apiUpdateVisitorRequest(id, record) {
  return updateVisitorEntity("/api/visitors/requests", STORAGE_KEYS.REQUESTS, id, record);
}

export function apiCreateAppointment(record) {
  return createVisitorEntity("/api/visitors/appointments", STORAGE_KEYS.APPOINTMENTS, record);
}

export function apiUpdateAppointment(id, record) {
  return updateVisitorEntity("/api/visitors/appointments", STORAGE_KEYS.APPOINTMENTS, id, record);
}

export function apiUpdateMaterialInward(id, record) {
  return updateVisitorEntity("/api/visitors/material-inward", STORAGE_KEYS.MATERIAL_INWARD, id, record);
}

export function apiUpdateMaterialOutward(id, record) {
  return updateVisitorEntity("/api/visitors/material-outward", STORAGE_KEYS.MATERIAL_OUTWARD, id, record);
}

export function apiUpdateSafetyClearance(id, record) {
  return updateVisitorEntity("/api/visitors/safety-clearances", STORAGE_KEYS.SAFETY_CLEARANCE, id, record);
}

export async function apiCreateVisitorRecord(record) {
  const created = await apiPost("/api/visitors/records", record);
  await fetchLiveVisitorData(STORAGE_KEYS.VISITORS);
  return created;
}

export async function apiUpdateVisitorRecord(id, record) {
  const updated = await apiPut(`/api/visitors/records/${id}`, record);
  await fetchLiveVisitorData(STORAGE_KEYS.VISITORS);
  return updated;
}

export async function apiDeleteVisitorRecord(id) {
  const deleted = await apiDelete(`/api/visitors/records/${id}`);
  await fetchLiveVisitorData(STORAGE_KEYS.VISITORS);
  return deleted;
}

export async function apiCheckInVisitor(id, extra = {}) {
  const res = await apiPut(`/api/visitors/records/${id}/check-in`, extra || {});
  await fetchLiveVisitorData(STORAGE_KEYS.VISITORS);
  return res;
}

export async function apiCheckOutVisitor(id) {
  const res = await apiPut(`/api/visitors/records/${id}/check-out`, {});
  await fetchLiveVisitorData(STORAGE_KEYS.VISITORS);
  return res;
}
