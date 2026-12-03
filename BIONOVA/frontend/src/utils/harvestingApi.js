// ==========================================================================
// harvestingApi.js - Centralized API Service for Biomass Harvesting Module
// ==========================================================================
import { apiGet, apiPost, apiPut, apiDelete } from "./api";

const STORAGE_KEYS = {
  BATCHES: "bioNovaHarvestBatches",
  PARCELS: "bioNovaPlantationParcels",
  FLEET: "bioNovaHarvestFleet",
  BUNKERS: "bioNovaSilageBunkers"
};

const getLocal = (key, defaultVal = []) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultVal;
  } catch (e) {
    return defaultVal;
  }
};

const setLocal = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {}
};

// ─── 1. HARVEST BATCHES / CYCLES ───────────────────────────────────────────

export async function getHarvestBatches() {
  try {
    const res = await apiGet("/api/harvesting/batches");
    if (res && Array.isArray(res)) {
      setLocal(STORAGE_KEYS.BATCHES, res);
      return res;
    }
  } catch (e) {}
  return [];
}

export async function saveHarvestBatch(batch) {
  const current = getLocal(STORAGE_KEYS.BATCHES, []);
  const exists = current.some(b => b.id === batch.id);
  const updated = exists
    ? current.map(b => (b.id === batch.id ? { ...b, ...batch } : b))
    : [batch, ...current];
  setLocal(STORAGE_KEYS.BATCHES, updated);

  try {
    if (exists && batch.id) {
      return await apiPut(`/api/harvesting/batches/${batch.id}`, batch);
    } else {
      return await apiPost("/api/harvesting/batches", batch);
    }
  } catch (e) {
    console.warn("Harvest batch backend sync failed, local copy preserved:", e);
  }
  return batch;
}

export async function deleteHarvestBatch(id) {
  const current = getLocal(STORAGE_KEYS.BATCHES, []);
  const updated = current.filter(b => b.id !== id);
  setLocal(STORAGE_KEYS.BATCHES, updated);

  try {
    await apiDelete(`/api/harvesting/batches/${id}`);
  } catch (e) {
    console.warn("Harvest batch backend delete failed:", e);
  }
  return true;
}

// ─── 2. CONTRACTED PLANTATION BLOCKS (PARCELS) ──────────────────────────────

export async function getPlantationParcels() {
  try {
    const res = await apiGet("/api/harvesting/parcels");
    if (res && Array.isArray(res)) {
      setLocal(STORAGE_KEYS.PARCELS, res);
      return res;
    }
  } catch (e) {}
  return [];
}

export async function savePlantationParcel(parcel) {
  const current = getLocal(STORAGE_KEYS.PARCELS, []);
  const exists = current.some(p => p.id === parcel.id);
  const updated = exists
    ? current.map(p => (p.id === parcel.id ? { ...p, ...parcel } : p))
    : [parcel, ...current];
  setLocal(STORAGE_KEYS.PARCELS, updated);

  try {
    if (exists && parcel.id) {
      return await apiPut(`/api/harvesting/parcels/${parcel.id}`, parcel);
    } else {
      return await apiPost("/api/harvesting/parcels", parcel);
    }
  } catch (e) {
    console.warn("Plantation parcel backend sync failed, local copy preserved:", e);
  }
  return parcel;
}

export async function deletePlantationParcel(id) {
  const current = getLocal(STORAGE_KEYS.PARCELS, []);
  const updated = current.filter(p => p.id !== id);
  setLocal(STORAGE_KEYS.PARCELS, updated);

  try {
    await apiDelete(`/api/harvesting/parcels/${id}`);
  } catch (e) {
    console.warn("Plantation parcel backend delete failed:", e);
  }
  return true;
}

// ─── 3. FORAGE HARVESTERS & MACHINERY FLEET ────────────────────────────────

export async function getHarvestFleet() {
  try {
    const res = await apiGet("/api/harvesting/fleet");
    if (res && Array.isArray(res)) {
      setLocal(STORAGE_KEYS.FLEET, res);
      return res;
    }
  } catch (e) {}
  return [];
}

export async function saveHarvestFleet(unit) {
  const current = getLocal(STORAGE_KEYS.FLEET, []);
  const exists = current.some(f => f.id === unit.id);
  const updated = exists
    ? current.map(f => (f.id === unit.id ? { ...f, ...unit } : f))
    : [unit, ...current];
  setLocal(STORAGE_KEYS.FLEET, updated);

  try {
    if (exists && unit.id) {
      return await apiPut(`/api/harvesting/fleet/${unit.id}`, unit);
    } else {
      return await apiPost("/api/harvesting/fleet", unit);
    }
  } catch (e) {
    console.warn("Harvest fleet backend sync failed, local copy preserved:", e);
  }
  return unit;
}

export async function deleteHarvestFleet(id) {
  const current = getLocal(STORAGE_KEYS.FLEET, []);
  const updated = current.filter(f => f.id !== id);
  setLocal(STORAGE_KEYS.FLEET, updated);

  try {
    await apiDelete(`/api/harvesting/fleet/${id}`);
  } catch (e) {
    console.warn("Harvest fleet backend delete failed:", e);
  }
  return true;
}

// ─── 4. SILAGE BUNKERS & ENSILING RESERVE ──────────────────────────────────

export async function getSilageBunkers() {
  try {
    const res = await apiGet("/api/harvesting/bunkers");
    if (res && Array.isArray(res)) {
      setLocal(STORAGE_KEYS.BUNKERS, res);
      return res;
    }
  } catch (e) {}
  return [];
}

export async function saveSilageBunker(bunker) {
  const current = getLocal(STORAGE_KEYS.BUNKERS, []);
  const exists = current.some(b => b.id === bunker.id);
  const updated = exists
    ? current.map(b => (b.id === bunker.id ? { ...b, ...bunker } : b))
    : [bunker, ...current];
  setLocal(STORAGE_KEYS.BUNKERS, updated);

  try {
    if (exists && bunker.id) {
      return await apiPut(`/api/harvesting/bunkers/${bunker.id}`, bunker);
    } else {
      return await apiPost("/api/harvesting/bunkers", bunker);
    }
  } catch (e) {
    console.warn("Silage bunker backend sync failed, local copy preserved:", e);
  }
  return bunker;
}

export async function deleteSilageBunker(id) {
  const current = getLocal(STORAGE_KEYS.BUNKERS, []);
  const updated = current.filter(b => b.id !== id);
  setLocal(STORAGE_KEYS.BUNKERS, updated);

  try {
    await apiDelete(`/api/harvesting/bunkers/${id}`);
  } catch (e) {
    console.warn("Silage bunker backend delete failed:", e);
  }
  return true;
}
