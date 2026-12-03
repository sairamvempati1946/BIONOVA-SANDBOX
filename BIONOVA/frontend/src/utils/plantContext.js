// Central utility for real plant master data and user plant access scoping

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

export const getAuthHeaders = () => ({
  "Content-Type": "application/json",
  "Authorization": `Bearer ${sessionStorage.getItem("authToken") || ""}`
});

/**
 * Returns the current logged-in user's plant context and restriction status.
 */
export const getUserPlantScope = () => {
  let userPltId = sessionStorage.getItem("userPltId") || localStorage.getItem("userPltId") || "";
  let userPltNm = sessionStorage.getItem("userPltNm") || localStorage.getItem("userPltNm") || "";
  const userRole = (sessionStorage.getItem("userRole") || sessionStorage.getItem("userDesignation") || "").toLowerCase();

  // If user has no plant in storage yet, fallback to the first active plant from Plant Master cache
  if (!userPltNm) {
    try {
      const cached = localStorage.getItem("bionova_real_plants");
      if (cached) {
        const plants = JSON.parse(cached);
        if (Array.isArray(plants) && plants.length > 0) {
          const first = plants[0];
          userPltNm = first.pltNm || first.plantName || first.name || "";
          userPltId = first.pltId || first.id || "";
          if (userPltNm) {
            sessionStorage.setItem("userPltNm", userPltNm);
            localStorage.setItem("userPltNm", userPltNm);
          }
          if (userPltId) {
            sessionStorage.setItem("userPltId", String(userPltId));
            localStorage.setItem("userPltId", String(userPltId));
          }
        }
      }
    } catch (e) {}
  }

  // Everyone (including Admin) is strictly plant-scoped. No separate bypass for admin.
  return {
    isPlantRestricted: true,
    userPltId,
    userPltNm: (userPltNm || "").trim(),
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
 * Fetches real active plants from /api/plants, falls back to cache or storage.
 */
export const fetchActivePlants = async () => {
  let plants = [];
  try {
    const res = await fetch(`${apiBaseUrl}/api/plants`, {
      headers: getAuthHeaders()
    });
    if (res.ok) {
      plants = await res.json();
      if (Array.isArray(plants) && plants.length > 0) {
        localStorage.setItem("bionova_real_plants", JSON.stringify(plants));
        return plants;
      }
    }
  } catch (e) {
    console.warn("Failed to fetch plants from API, trying cache", e);
  }

  if (!plants || plants.length === 0) {
    try {
      const cached = localStorage.getItem("bionova_real_plants");
      if (cached) plants = JSON.parse(cached);
    } catch (e) {}
  }

  return Array.isArray(plants) ? plants : [];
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
