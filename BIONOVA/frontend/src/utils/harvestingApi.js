// ==========================================================================
// harvestingApi.js - Centralized API Service for Biomass Harvesting Module
// ==========================================================================
import { apiGet, apiPost, apiPut, apiDelete } from "./api";

function createHarvestingCrud(endpoint, label) {
  const persistedIds = new Set();

  return {
    async getAll(plantLocation = "") {
      try {
        const query = plantLocation ? `?plantLocation=${encodeURIComponent(plantLocation)}` : "";
        const res = await apiGet(`/api/harvesting/${endpoint}${query}`);
        if (Array.isArray(res)) {
          persistedIds.clear();
          res.forEach(item => {
            if (item?.id) persistedIds.add(item.id);
          });
          return res;
        }
      } catch (err) {
        console.error(`Failed to load ${label}:`, err);
      }
      return [];
    },

    async save(record, isExplicitUpdate = null) {
      const isUpdate = isExplicitUpdate !== null
        ? Boolean(isExplicitUpdate)
        : Boolean(record?.id && persistedIds.has(record.id));
      try {
        const saved = isUpdate
          ? await apiPut(`/api/harvesting/${endpoint}/${encodeURIComponent(record.id)}`, record)
          : await apiPost(`/api/harvesting/${endpoint}`, record);
        if (saved?.id) persistedIds.add(saved.id);
        return saved || record;
      } catch (err) {
        console.error(`Failed to save ${label}:`, err);
        throw err;
      }
    },

    async remove(id) {
      try {
        await apiDelete(`/api/harvesting/${endpoint}/${encodeURIComponent(id)}`);
        persistedIds.delete(id);
        return true;
      } catch (err) {
        console.error(`Failed to delete ${label} (${id}):`, err);
        throw err;
      }
    }
  };
}

const batchesCrud = createHarvestingCrud("batches", "harvest batch");
export const getHarvestBatches = batchesCrud.getAll;
export const saveHarvestBatch = batchesCrud.save;
export const deleteHarvestBatch = batchesCrud.remove;

const parcelsCrud = createHarvestingCrud("parcels", "plantation parcel");
export const getPlantationParcels = parcelsCrud.getAll;
export const savePlantationParcel = parcelsCrud.save;
export const deletePlantationParcel = parcelsCrud.remove;

const fleetCrud = createHarvestingCrud("fleet", "harvest machinery");
export const getHarvestFleet = fleetCrud.getAll;
export const saveHarvestFleet = fleetCrud.save;
export const deleteHarvestFleet = fleetCrud.remove;

const bunkersCrud = createHarvestingCrud("bunkers", "silage bunker");
export const getSilageBunkers = bunkersCrud.getAll;
export const saveSilageBunker = bunkersCrud.save;
export const deleteSilageBunker = bunkersCrud.remove;
