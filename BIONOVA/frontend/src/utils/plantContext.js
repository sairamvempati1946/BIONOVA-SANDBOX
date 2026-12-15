// Central utility for real plant master data and user plant access scoping
import { apiGet } from "./api";

/**
 * Returns the current logged-in user's plant context and restriction status.
 */
export const getUserPlantScope = () => {
  let userPltId = sessionStorage.getItem("userPltId") || localStorage.getItem("userPltId") || "";
  let userPltNm = sessionStorage.getItem("userPltNm") || localStorage.getItem("userPltNm") || "";
  const userCoyId = sessionStorage.getItem("userCoyId") || localStorage.getItem("userCoyId") || "";
  const userCoyNm = sessionStorage.getItem("userCoyNm") || localStorage.getItem("userCoyNm") || "";
  const userRole = (sessionStorage.getItem("userRole") || sessionStorage.getItem("userDesignation") || "").toLowerCase();
  if (!userPltId) userPltNm = "";
  return {
    isPlantRestricted: Boolean(userPltId),
    userPltId,
    userPltNm: (userPltNm || "").trim(),
    userCoyId,
    userCoyNm: (userCoyNm || "").trim(),
    isCompanyScoped: !userPltId && Boolean(userCoyId),
    isGlobalAdmin: false,
    role: userRole
  };
};

/**
 * Normalizes plant name comparison (case-insensitive, trims, checks contains, strips 'Plant 1 - ')
 */
export const isPlantMatch = (itemPlant, targetPlant) => {
  if (!targetPlant || !targetPlant.trim()) return true;
  if (!itemPlant || !itemPlant.trim()) return false;

  const s1 = String(itemPlant).trim().toLowerCase();
  const s2 = String(targetPlant).trim().toLowerCase();

  if (s1 === s2) return true;
  if (s1.includes(s2) || s2.includes(s1)) return true;

  // Clean strings by removing prefixes like "plant 1 - ", "plant 2 -", "(rangareddy)", etc.
  const clean1 = s1.replace(/^(plant\s*\d+\s*[-:]*\s*)/i, '').replace(/\s*\([^)]*\)/g, '').trim();
  const clean2 = s2.replace(/^(plant\s*\d+\s*[-:]*\s*)/i, '').replace(/\s*\([^)]*\)/g, '').trim();

  if (clean1 && clean2) {
    if (clean1 === clean2) return true;
    if (clean1.includes(clean2) || clean2.includes(clean1)) return true;
  }

  // Also check core name words (e.g. "hyderabad", "medak", "nalgonda", "sivaram")
  const words1 = clean1.split(/[\s-]+/).filter(w => w.length > 3);
  const words2 = clean2.split(/[\s-]+/).filter(w => w.length > 3);
  for (const w of words2) {
    if (words1.includes(w)) return true;
  }

  return false;
};

/**
 * Fetches plants available to the logged-in user. A plant employee gets only their
 * assigned plant, a company employee gets their company's plants, and an unscoped
 * account gets the global list without assigning its first row as the user's plant.
 */
export const fetchActivePlants = async () => {
  const { userPltId, userPltNm, userCoyId } = getUserPlantScope();
  const cacheKey = userPltId ? `bionova_plants_${userPltId}` : userCoyId ? `bionova_company_plants_${userCoyId}` : "bionova_real_plants";
  const cachePlants = () => {
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || "[]");
      if (!Array.isArray(cached)) return [];
      if (userPltId) return cached.filter(p => String(p.pltId || p.id || "") === String(userPltId));
      if (userCoyId) return cached.filter(p => String(p.coyId || p.companyId || "") === String(userCoyId));
      return cached;
    } catch { return []; }
  };
  if (userPltId) {
    try {
      const plant = await apiGet(`/api/plants/${userPltId}`);
      if (plant) {
        const resolved = { ...plant, pltNm: plant.pltNm || plant.plantNm || userPltNm };
        localStorage.setItem(cacheKey, JSON.stringify([resolved]));
        return [resolved];
      }
    } catch (e) { console.warn("Failed to fetch assigned plant", e); }
    const cached = cachePlants();
    return cached.length ? cached : (userPltNm ? [{ pltId: userPltId, pltNm: userPltNm }] : []);
  }
  if (userCoyId) {
    try {
      const plants = await apiGet(`/api/plants/by-company/${userCoyId}`);
      if (Array.isArray(plants) && plants.length > 0) {
        localStorage.setItem(cacheKey, JSON.stringify(plants));
        return plants;
      }
      // Empty by-company result (e.g. plant coy_id unset): fall back to the
      // full plant list filtered by company, then to the full list — a
      // company user must never be left with an empty dropdown (BN-QA-271).
      const allPlants = await apiGet("/api/plants").catch(() => []);
      if (Array.isArray(allPlants) && allPlants.length > 0) {
        const mine = allPlants.filter(p => String(p.coyId ?? p.companyId ?? "") === String(userCoyId));
        const resolved = mine.length ? mine : allPlants;
        localStorage.setItem(cacheKey, JSON.stringify(resolved));
        return resolved;
      }
    } catch (e) { console.warn("Failed to fetch company plants", e); }
    const cached = cachePlants();
    if (cached.length) return cached;
    try {
      const allPlants = await apiGet("/api/plants");
      if (Array.isArray(allPlants) && allPlants.length > 0) {
        const mine = allPlants.filter(p => String(p.coyId ?? p.companyId ?? "") === String(userCoyId));
        return mine.length ? mine : allPlants;
      }
    } catch (e) { console.warn("Fallback plant fetch failed", e); }
    return [];
  }
  try {
    const res = await apiGet("/api/plants");
    if (Array.isArray(res) && res.length > 0) {
      localStorage.setItem("bionova_real_plants", JSON.stringify(res));
      return res;
    }
  } catch (e) {
    console.warn("Failed to fetch plants from API, trying cache", e);
  }
  return cachePlants();
};

/**
 * Helper to filter records by user plant restriction.
 */
export const filterRecordsByPlant = (list, plantAccessor) => {
  const { isPlantRestricted, userPltNm } = getUserPlantScope();
  if (!isPlantRestricted || !userPltNm) return list;

  return list.filter(item => {
    let plantVal = "";
    if (typeof plantAccessor === "function") {
      plantVal = plantAccessor(item);
    } else if (typeof plantAccessor === "string") {
      plantVal = item[plantAccessor];
    } else {
      plantVal = item.plantLocation || item.facility || item.plantFacility || item.yardLocation || item.location;
    }
    // If the record has no plant specified, let it show or match
    if (!plantVal) return true;
    return isPlantMatch(plantVal, userPltNm);
  });
};
