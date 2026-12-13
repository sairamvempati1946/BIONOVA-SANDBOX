// ==========================================================================
// supplyChainApi.js - Centralized API Service for Supply Chain & Operations
// ==========================================================================
import { apiGet, apiPost, apiPut, apiDelete } from "./api";

function isPersistedId(id) {
  return typeof id === "number" && id > 0 && id < 1000000000000;
}

function createSupplyChainCrud(path, label) {
  return {
    async getAll() {
      try {
        const res = await apiGet(path);
        if (Array.isArray(res)) return res;
      } catch (err) {
        console.error(`Failed to load ${label}:`, err);
      }
      return [];
    },

    async save(record) {
      const hasId = Boolean(record?.id);
      const isUpdate = hasId && isPersistedId(record.id);
      try {
        const saved = isUpdate
          ? await apiPut(`${path}/${record.id}`, record)
          : await apiPost(path, { ...record, id: undefined });
        // Return null (not the local record) when the backend did not persist
        // anything, so callers do not show a record that vanishes on refresh.
        return saved || null;
      } catch (err) {
        console.error(`Failed to save ${label}:`, err);
        return null;
      }
    },

    async remove(id) {
      try {
        await apiDelete(`${path}/${id}`);
        return true;
      } catch (err) {
        console.error(`Failed to delete ${label} (${id}):`, err);
        return false;
      }
    }
  };
}

// ─── 1. PROCUREMENT & PO MANAGEMENT ────────────────────────────────────────
const suppliersCrud = createSupplyChainCrud("/api/procurement/suppliers", "procurement supplier");
export const getProcurementSuppliers = suppliersCrud.getAll;
export const saveProcurementSupplier = suppliersCrud.save;
export const deleteProcurementSupplier = suppliersCrud.remove;

const requisitionsCrud = createSupplyChainCrud("/api/procurement/requisitions", "purchase requisition");
export const getPurchaseRequisitions = requisitionsCrud.getAll;
export const savePurchaseRequisition = requisitionsCrud.save;
export const deletePurchaseRequisition = requisitionsCrud.remove;

const purchaseOrdersCrud = createSupplyChainCrud("/api/procurement/purchase-orders", "purchase order");
export const getPurchaseOrders = purchaseOrdersCrud.getAll;
export const savePurchaseOrder = purchaseOrdersCrud.save;
export const deletePurchaseOrder = purchaseOrdersCrud.remove;

const deliveryNotesCrud = createSupplyChainCrud("/api/procurement/delivery-notes", "delivery note");
export const getDeliveryNotes = deliveryNotesCrud.getAll;
export const saveDeliveryNote = deliveryNotesCrud.save;
export const deleteDeliveryNote = deliveryNotesCrud.remove;

// ─── 2. ASSET MAINTENANCE (CMMS) ───────────────────────────────────────────
const assetsCrud = createSupplyChainCrud("/api/asset-maintenance/assets", "machinery asset");
export const getMachineryAssets = assetsCrud.getAll;
export const saveMachineryAsset = assetsCrud.save;
export const deleteMachineryAsset = assetsCrud.remove;

const schedulesCrud = createSupplyChainCrud("/api/asset-maintenance/schedules", "maintenance schedule");
export const getMaintenanceSchedules = schedulesCrud.getAll;
export const saveMaintenanceSchedule = schedulesCrud.save;
export const deleteMaintenanceSchedule = schedulesCrud.remove;

const incidentsCrud = createSupplyChainCrud("/api/asset-maintenance/incidents", "breakdown incident");
export const getBreakdownIncidents = incidentsCrud.getAll;
export const saveBreakdownIncident = incidentsCrud.save;
export const deleteBreakdownIncident = incidentsCrud.remove;

const servicingCostsCrud = createSupplyChainCrud("/api/asset-maintenance/servicing-costs", "servicing cost log");

function normalizeServicingCost(log) {
  const spares = Number(log.sparesCost ?? log.spares_cost ?? 0);
  const labor = Number(log.laborCost ?? log.labor_cost ?? 0);
  const vendorFee = Number(log.externalVendorFee ?? log.external_vendor_fee ?? 0);
  const totalCost = Number(
    log.totalCost !== undefined && log.totalCost !== null && Number(log.totalCost) > 0
      ? log.totalCost
      : spares + labor + vendorFee
  );
  return {
    ...log,
    sparesCost: spares,
    laborCost: labor,
    externalVendorFee: vendorFee,
    totalCost
  };
}

export async function getServicingCostLogs() {
  const list = await servicingCostsCrud.getAll();
  return list.map(normalizeServicingCost);
}

export async function saveServicingCostLog(log) {
  return servicingCostsCrud.save(normalizeServicingCost(log));
}

export const deleteServicingCostLog = servicingCostsCrud.remove;

// ─── 3. FLEET & DISPATCH LOGISTICS ─────────────────────────────────────────
const tripsCrud = createSupplyChainCrud("/api/dispatch-logistics/trip-sheets", "vehicle trip sheet");
export const getVehicleTripSheets = tripsCrud.getAll;
export const saveVehicleTripSheet = tripsCrud.save;
export const deleteVehicleTripSheet = tripsCrud.remove;

const driversCrud = createSupplyChainCrud("/api/dispatch-logistics/drivers", "driver");
export const getDrivers = driversCrud.getAll;
export const saveDriver = driversCrud.save;
export const deleteDriver = driversCrud.remove;

const weighbridgeCrud = createSupplyChainCrud("/api/dispatch-logistics/weighbridge-slips", "weighbridge slip");
export const getLogisticsWeighbridgeSlips = weighbridgeCrud.getAll;
export const saveLogisticsWeighbridgeSlip = weighbridgeCrud.save;
export const deleteLogisticsWeighbridgeSlip = weighbridgeCrud.remove;

const tempLogsCrud = createSupplyChainCrud("/api/dispatch-logistics/temperature-logs", "transit temperature log");
export const getTransitTemperatureLogs = tempLogsCrud.getAll;
export const saveTransitTemperatureLog = tempLogsCrud.save;
export const deleteTransitTemperatureLog = tempLogsCrud.remove;

const routesCrud = createSupplyChainCrud("/api/dispatch-logistics/routes", "dispatch route");
export const getDispatchRoutes = routesCrud.getAll;
export const saveDispatchRoute = routesCrud.save;
export const deleteDispatchRoute = routesCrud.remove;
