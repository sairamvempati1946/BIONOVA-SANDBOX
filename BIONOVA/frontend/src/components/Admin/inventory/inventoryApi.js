// ==========================================================================
// BioNova Inventory Module - Centralized Live API Service
// Connects exclusively to Spring Boot Backend (/api/inventory/**)
// ==========================================================================
import { apiGet, apiPost, apiPut, apiDelete } from "../../../utils/api";

function isPersistedId(id) {
  return typeof id === "number" && id > 0 && id < 1000000000000;
}

function createInventoryCrud(endpoint, mapper, normalizePayload = null) {
  return {
    async getAll() {
      try {
        const res = await apiGet(`/api/inventory/${endpoint}`);
        // Accept a raw array or a wrapped { data } / { content } payload.
        const rows = Array.isArray(res) ? res
          : Array.isArray(res?.data) ? res.data
          : Array.isArray(res?.content) ? res.content
          : null;
        if (rows) {
          return rows.map(mapper);
        }
      } catch (err) {
        console.error(`Failed to fetch /api/inventory/${endpoint}:`, err);
      }
      return [];
    },

    async save(item, id = null) {
      const candidateId = id ?? item.id;
      const isUpdate = isPersistedId(candidateId);
      // Send only canonical backend fields. UI records carry duplicate alias
      // keys (e.g. pan + panNo, name + vendorName, code + sku + specCode);
      // sending the stale aliases alongside edited values made the backend
      // overwrite the new value depending on JSON key order.
      const payload = normalizePayload ? normalizePayload(item) : { ...item };
      if (isUpdate) {
        payload.id = candidateId;
      } else {
        // Creates must not send a temporary client-side id to the backend.
        payload.id = undefined;
      }
      try {
        const apiRes = isUpdate
          ? await apiPut(`/api/inventory/${endpoint}/${candidateId}`, payload)
          : await apiPost(`/api/inventory/${endpoint}`, payload);
        if (apiRes && apiRes.id) {
          return mapper(apiRes);
        }
        console.error(`Save to /api/inventory/${endpoint} returned no record:`, apiRes);
        return null;
      } catch (err) {
        // Do NOT fabricate a local record on failure: callers must be able to
        // tell the save did not persist (previously the optimistic local copy
        // vanished on page refresh).
        console.error(`Failed to save /api/inventory/${endpoint}:`, err);
        return null;
      }
    },

    async remove(id) {
      if (!isPersistedId(id)) return false;
      try {
        await apiDelete(`/api/inventory/${endpoint}/${id}`);
        return true;
      } catch (err) {
        console.error(`Failed to delete /api/inventory/${endpoint}/${id}:`, err);
        return false;
      }
    }
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. ITEMS (inventory_items)
// ─────────────────────────────────────────────────────────────────────────────
function mapItemFromDb(r) {
  // Item Type / Grade / Pack Size are segments of the SKU
  // (AGR-[ITEM]-[GRADE]-[PACK]-[SERIAL]); surface them so edits to the
  // Feed Item Quality Grade persist and are reflected in the UI after reload.
  const skuParts = String(r.sku || "").split("-");
  const fromSku = skuParts.length >= 5 ? { itemType: skuParts[1], grade: skuParts[2], packSize: skuParts[3] } : {};
  const isBiomass = /biomass|grass|feedstock/i.test(`${r.category || ""} ${r.name || ""}`) && (fromSku.itemType || r.itemType) !== "BIO";
  return {
    id: r.id,
    sku: r.sku || "",
    itemType: r.itemType || fromSku.itemType || "",
    grade: r.grade || fromSku.grade || "",
    packSize: r.packSize || fromSku.packSize || "",
    name: r.name || "",
    category: r.category || "Seeds",
    batchNo: r.batch_no || r.batchNo || "",
    currentStock: r.current_stock !== undefined && r.current_stock !== null ? Number(r.current_stock) : (r.currentStock || 0),
    reorderThreshold: r.reorder_threshold !== undefined && r.reorder_threshold !== null ? Number(r.reorder_threshold) : (r.reorderThreshold || 0),
    uom: (isBiomass && String(r.uom || "").toLowerCase() === "liters")
      ? "Kg"
      : (r.uom || "Kg"),
    plantLocation: r.plant_location || r.plantLocation || "",
    unitCost: r.unit_cost !== undefined && r.unit_cost !== null ? Number(r.unit_cost) : (r.unitCost || 0),
    expiryDate: r.expiry_date || r.expiryDate || "",
    status: r.status || "In Stock",
    notes: r.remarks || r.notes || "",
    remarks: r.remarks || r.notes || "",
    supplier: r.supplier || ""
  };
}

const itemsCrud = createInventoryCrud("items", mapItemFromDb);
export const getInventoryItems = itemsCrud.getAll;
export const saveInventoryItem = itemsCrud.save;
export const deleteInventoryItem = itemsCrud.remove;

// ─────────────────────────────────────────────────────────────────────────────
// 2. CIVIL MATERIALS BOM (inventory_civil_bom)
// ─────────────────────────────────────────────────────────────────────────────
function mapCivilFromDb(r) {
  const p = r.planned_qty ?? r.bomRequiredQty ?? r.plannedQty ?? 0;
  const i = r.issued_qty ?? r.allocatedQty ?? r.issuedQty ?? 0;
  const allocatedStructure = r.allocated_structure || r.allocatedStructure || r.target_structure || r.targetStructure || "";
  const currentStockRaw = r.current_stock ?? r.currentStock;
  const procuredQtyRaw = r.procured_qty ?? r.procuredQty;
  return {
    id: r.id,
    code: r.spec_code || r.code || r.specCode || r.sku || "",
    sku: r.spec_code || r.code || r.specCode || r.sku || "",
    specCode: r.spec_code || r.specCode || r.code || r.sku || "",
    name: r.material_name || r.name || r.materialName || "",
    materialName: r.material_name || r.materialName || r.name || "",
    stage: r.stage || r.category || "",
    category: r.stage || r.category || "",
    bomRequiredQty: Number(p),
    plannedQty: Number(p),
    allocatedQty: Number(i),
    issuedQty: Number(i),
    procuredQty: procuredQtyRaw !== null && procuredQtyRaw !== undefined ? Number(procuredQtyRaw) : Number(p),
    currentStock: currentStockRaw !== null && currentStockRaw !== undefined ? Number(currentStockRaw) : Math.max(0, Number(p) - Number(i)),
    uom: r.uom || "",
    supplier: r.supplier || "",
    deliveryStatus: r.delivery_status || r.deliveryStatus || r.status || "",
    status: r.delivery_status || r.status || r.deliveryStatus || "",
    unitCost: Number(r.cost_per_unit ?? r.unitCost ?? r.costPerUnit ?? 0),
    costPerUnit: Number(r.cost_per_unit ?? r.costPerUnit ?? r.unitCost ?? 0),
    inspectionStatus: r.inspection_status || r.inspectionStatus || "",
    gradeSpec: r.grade_spec || r.gradeSpec || "",
    targetStructure: allocatedStructure,
    allocatedStructure,
    yardLocation: r.yard_location || r.yardLocation || "",
    notes: r.notes || "",
    plantLocation: r.plant_location || r.plantLocation || ""
  };
}

/** Sends only canonical Civil BOM fields so edited SKU/material values cannot
 *  be overwritten by stale alias copies (code/sku/specCode, name/materialName…). */
function normalizeCivilPayload(item) {
  const specCode = item.specCode || item.code || item.sku || "";
  return {
    specCode,
    materialName: item.materialName || item.name || "",
    stage: item.stage || item.category || "",
    plannedQty: Number(item.plannedQty ?? item.bomRequiredQty ?? 0),
    issuedQty: Number(item.issuedQty ?? item.allocatedQty ?? 0),
    uom: item.uom || "",
    supplier: item.supplier || "",
    deliveryStatus: item.deliveryStatus || item.status || "",
    costPerUnit: Number(item.costPerUnit ?? item.unitCost ?? 0),
    inspectionStatus: item.inspectionStatus || "",
    gradeSpec: item.gradeSpec || "",
    procuredQty: Number(item.procuredQty ?? item.plannedQty ?? item.bomRequiredQty ?? 0),
    currentStock: Number(item.currentStock ?? 0),
    allocatedStructure: item.allocatedStructure || item.targetStructure || "",
    yardLocation: item.yardLocation || "",
    notes: item.notes || "",
    plantLocation: item.plantLocation || ""
  };
}

const civilCrud = createInventoryCrud("civil-bom", mapCivilFromDb, normalizeCivilPayload);
export const getCivilMaterials = civilCrud.getAll;
export const saveCivilMaterial = civilCrud.save;
export const deleteCivilMaterial = civilCrud.remove;

// ─────────────────────────────────────────────────────────────────────────────
// 3. FASTENERS & HARDWARE (inventory_fasteners)
// ─────────────────────────────────────────────────────────────────────────────
function mapFastenerFromDb(r) {
  return {
    id: r.id,
    sku: r.item_code || r.sku || r.itemCode || "",
    itemCode: r.item_code || r.itemCode || "",
    name: r.description || r.name || "",
    description: r.description || r.name || "",
    category: r.category || "",
    grade: r.grade || "",
    threadSpec: r.size || r.threadSpec || "",
    size: r.size || r.threadSpec || "",
    coating: r.coating || "",
    batchNo: r.batch_no || r.batchNo || "",
    heatNo: r.heat_no || r.heatNo || "",
    mtcCertNo: r.standard_cert || r.mtcCertNo || r.standardCert || "",
    standardCert: r.standard_cert || r.standardCert || "",
    location: r.bin_location || r.location || r.binLocation || "",
    binLocation: r.bin_location || r.binLocation || r.location || "",
    currentStock: Number(r.in_stock ?? r.currentStock ?? r.inStock ?? 0),
    inStock: Number(r.in_stock ?? r.inStock ?? r.currentStock ?? 0),
    reorderThreshold: Number(r.reorder_level ?? r.reorderThreshold ?? r.reorderLevel ?? 0),
    reorderLevel: Number(r.reorder_level ?? r.reorderLevel ?? r.reorderThreshold ?? 0),
    uom: r.uom || "",
    unitCost: Number(r.unit_cost ?? r.unitCost ?? 0),
    supplier: r.supplier || "",
    application: r.application || "",
    plantLocation: r.plant_location || r.plantLocation || ""
  };
}

function normalizeFastenerPayload(item) {
  return {
    item_code: item.sku || item.itemCode || "",
    description: item.name || item.description || "",
    category: item.category || "",
    grade: item.grade || "",
    size: item.threadSpec || item.size || "",
    coating: item.coating || "",
    batch_no: item.batchNo || "",
    heat_no: item.heatNo || "",
    standard_cert: item.mtcCertNo || item.standardCert || "",
    mtc_file_name: item.mtcFileName || "",
    tensile_strength: item.tensileStrength || "",
    yield_strength: item.yieldStrength || "",
    bin_location: item.location || item.binLocation || "",
    in_stock: Number(item.currentStock ?? item.inStock ?? 0),
    reorder_level: Number(item.reorderThreshold ?? item.reorderLevel ?? 0),
    uom: item.uom || "",
    unit_cost: Number(item.unitCost ?? 0),
    supplier: item.supplier || "",
    application: item.application || "",
    plant_location: item.plantLocation || ""
  };
}

const fastenersCrud = createInventoryCrud("fasteners", mapFastenerFromDb, normalizeFastenerPayload);
export const getFasteners = fastenersCrud.getAll;
export const saveFastener = fastenersCrud.save;
export const deleteFastener = fastenersCrud.remove;

// ─────────────────────────────────────────────────────────────────────────────
// 4. PIPING & INSTRUMENTATION (inventory_piping)
// ─────────────────────────────────────────────────────────────────────────────
function mapPipingFromDb(r) {
  return {
    id: r.id,
    tagNo: r.tag_no || r.tagNo || "",
    tag_no: r.tag_no || r.tagNo || "",
    name: r.component_name || r.name || r.componentName || "",
    componentName: r.component_name || r.componentName || "",
    pidLineRef: r.pnd_ref || r.pidLineRef || r.pndRef || "",
    pndRef: r.pnd_ref || r.pndRef || "",
    sizeRating: r.pressure_rating || r.line_size || r.sizeRating || "",
    pressureRating: r.pressure_rating || r.pressureRating || "",
    lineSize: r.line_size || r.lineSize || "",
    material: r.material_moc || r.material || r.materialMoc || "",
    materialMoc: r.material_moc || r.materialMoc || r.material || "",
    endConnection: r.end_connection || r.endConnection || "",
    operatingTemp: r.operatingTemp || r.temp_rating || r.tempRating || "",
    currentStock: Number(r.stock_qty ?? r.currentStock ?? r.stockQty ?? 0),
    stockQty: Number(r.stock_qty ?? r.stockQty ?? r.currentStock ?? 0),
    reorderThreshold: Number(r.reorder_point ?? r.reorderThreshold ?? r.reorderPoint ?? 0),
    reorderPoint: Number(r.reorder_point ?? r.reorderPoint ?? r.reorderThreshold ?? 0),
    category: r.valve_type || r.category || r.valveType || "",
    valveType: r.valve_type || r.valveType || r.category || "",
    location: r.plant_location || r.location || r.plantLocation || "",
    plantLocation: r.plant_location || r.plantLocation || "",
    uom: r.uom || "",
    unitCost: Number(r.unit_cost ?? r.unitCost ?? 0),
    supplier: r.supplier || "",
    notes: r.notes || ""
  };
}

function normalizePipingPayload(item) {
  return {
    tag_no: item.tagNo || item.sku || item.tag_no || "",
    component_name: item.name || item.componentName || "",
    pnd_ref: item.pidLineRef || item.pndRef || "",
    pressure_rating: item.pressureRating || item.sizeRating || "",
    line_size: item.lineSize || item.line_size || "",
    material_moc: item.material || item.materialMoc || "",
    end_connection: item.endConnection || "",
    temp_rating: item.operatingTemp || item.tempRating || "",
    stock_qty: Number(item.currentStock ?? item.stockQty ?? 0),
    reorder_point: Number(item.reorderThreshold ?? item.reorderPoint ?? 0),
    valve_type: item.category || item.valveType || "",
    // plant_location must be a real plant (scope filter), never warehouse text.
    plant_location: item.plantLocation || "",
    uom: item.uom || "",
    unit_cost: Number(item.unitCost ?? 0),
    supplier: item.supplier || "",
    notes: item.notes || ""
  };
}

const pipingCrud = createInventoryCrud("piping", mapPipingFromDb, normalizePipingPayload);
export const getPipingSpares = pipingCrud.getAll;
export const savePipingSpare = pipingCrud.save;
export const deletePipingSpare = pipingCrud.remove;

// ─────────────────────────────────────────────────────────────────────────────
// 5. EQUIPMENT WARRANTY (inventory_warranty)
// ─────────────────────────────────────────────────────────────────────────────
function mapWarrantyFromDb(r) {
  return {
    id: r.id,
    assetTag: r.tag_code || r.assetTag || r.machineTag || r.tagCode || "",
    tagCode: r.tag_code || r.tagCode || "",
    machineTag: r.tag_code || r.machineTag || r.tagCode || "",
    machineName: r.equipment_name || r.machineName || r.equipmentName || r.name || "",
    equipmentName: r.equipment_name || r.equipmentName || "",
    name: r.equipment_name || r.name || r.equipmentName || "",
    oem: r.oem_vendor || r.oem || r.oemVendor || "",
    oemVendor: r.oem_vendor || r.oemVendor || "",
    plantLocation: r.plant_location || r.plantLocation || "",
    purchaseDate: r.purchase_date || r.purchaseDate || "",
    commissionDate: r.commissioning_date || r.commissionDate || r.commissioningDate || "",
    commissioningDate: r.commissioning_date || r.commissioningDate || "",
    warrantyStartDate: r.warranty_start_date || r.warrantyStartDate || r.commissioning_date || r.commissioningDate || "",
    warrantyEndDate: r.warranty_expires_on || r.warrantyEndDate || r.warrantyExpiresOn || "",
    warrantyExpiresOn: r.warranty_expires_on || r.warrantyExpiresOn || "",
    contractType: r.contract_type || r.contractType || "",
    slaResponseHours: r.sla_response_hours ?? r.slaResponseHours ?? "",
    serviceContact: r.service_contact || r.serviceContact || r.amc_vendor || "",
    serviceEmail: r.service_email || r.serviceEmail || "",
    nextServiceDate: r.next_service_date || r.nextServiceDate || "",
    amcVendor: r.amc_vendor || r.amcVendor || "",
    amcActive: Boolean(r.amc_active ?? r.amcActive),
    claimHistory: r.claim_history || r.claimHistory || "",
    status: r.status || "",
    serialNo: r.serial_no || r.serialNo || ""
  };
}

function normalizeWarrantyPayload(item) {
  return {
    equipmentName: item.equipmentName || item.machineName || item.name || "",
    oemVendor: item.oemVendor || item.oem || "",
    plantLocation: item.plantLocation || "",
    commissioningDate: item.commissioningDate || item.commissionDate || "",
    warrantyExpiresOn: item.warrantyExpiresOn || item.warrantyEndDate || "",
    amcActive: Boolean(item.amcActive),
    amcVendor: item.amcVendor || "",
    claimHistory: item.claimHistory || "",
    status: item.status || "",
    serialNo: item.serialNo || "",
    purchaseDate: item.purchaseDate || "",
    warrantyStartDate: item.warrantyStartDate || "",
    contractType: item.contractType || "",
    slaResponseHours: item.slaResponseHours === "" || item.slaResponseHours == null ? null : Number(item.slaResponseHours),
    serviceEmail: item.serviceEmail || "",
    nextServiceDate: item.nextServiceDate || "",
    serviceContact: item.serviceContact || ""
  };
}

const warrantyCrud = createInventoryCrud("warranties", mapWarrantyFromDb, normalizeWarrantyPayload);
export const getEquipmentWarranties = warrantyCrud.getAll;
export const saveEquipmentWarranty = warrantyCrud.save;
export const deleteEquipmentWarranty = warrantyCrud.remove;

// ─────────────────────────────────────────────────────────────────────────────
// 6. STOCK EXPIRY & SYSTEM ALERTS (inventory_alerts)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Calculates dynamic real-time expiry details across 6 tiers:
 * 1. Expired / Daily Overdue (daysLeft <= 0)
 * 2. Below 7 Days (0 < daysLeft <= 7)
 * 3. Below 15 Days (7 < daysLeft <= 15)
 * 4. Below 30 Days (15 < daysLeft <= 30)
 * 5. Below 60 Days (30 < daysLeft <= 60)
 * 6. Below 90 Days (60 < daysLeft <= 90)
 */
export function getExpiryTierDetails(expiryDateStr) {
  if (!expiryDateStr || expiryDateStr === "N/A" || typeof expiryDateStr !== "string" || !expiryDateStr.trim()) {
    return { tierKey: "none", tierName: "No Expiry", label: "No Expiry", daysLeft: null, overdueDays: 0, isAlert: false };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateStr);
  if (isNaN(exp.getTime())) {
    return { tierKey: "none", tierName: "Invalid Date", label: "Invalid Date", daysLeft: null, overdueDays: 0, isAlert: false };
  }
  exp.setHours(0, 0, 0, 0);

  const diffMs = exp.getTime() - today.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    const overdueDays = Math.abs(daysLeft);
    return {
      tierKey: "expired",
      tierName: "Expired (Daily Overdue)",
      severity: "Critical",
      daysLeft,
      overdueDays,
      badgeText: `Expired (${overdueDays}d ago)`,
      color: "#dc2626",
      bg: "#fee2e2",
      border: "#fca5a5",
      isAlert: true
    };
  }
  if (daysLeft === 0) {
    return {
      tierKey: "expired_today",
      tierName: "Expires Today",
      severity: "Critical",
      daysLeft: 0,
      overdueDays: 0,
      badgeText: "Expires Today",
      color: "#dc2626",
      bg: "#fee2e2",
      border: "#fca5a5",
      isAlert: true
    };
  }
  if (daysLeft <= 7) {
    return {
      tierKey: "below_7",
      tierName: "Below 7 Days",
      severity: "Critical",
      daysLeft,
      overdueDays: 0,
      badgeText: `< 7d (${daysLeft}d left)`,
      color: "#dc2626",
      bg: "#fee2e2",
      border: "#fca5a5",
      isAlert: true
    };
  }
  if (daysLeft <= 15) {
    return {
      tierKey: "below_15",
      tierName: "Below 15 Days",
      severity: "High",
      daysLeft,
      overdueDays: 0,
      badgeText: `< 15d (${daysLeft}d left)`,
      color: "#ea580c",
      bg: "#ffedd5",
      border: "#fdba74",
      isAlert: true
    };
  }
  if (daysLeft <= 30) {
    return {
      tierKey: "below_30",
      tierName: "Below 30 Days",
      severity: "Warning",
      daysLeft,
      overdueDays: 0,
      badgeText: `< 30d (${daysLeft}d left)`,
      color: "#d97706",
      bg: "#fef3c7",
      border: "#fde68a",
      isAlert: true
    };
  }
  if (daysLeft <= 60) {
    return {
      tierKey: "below_60",
      tierName: "Below 60 Days",
      severity: "Moderate",
      daysLeft,
      overdueDays: 0,
      badgeText: `< 60d (${daysLeft}d left)`,
      color: "#ca8a04",
      bg: "#fef9c3",
      border: "#fef08a",
      isAlert: true
    };
  }
  if (daysLeft <= 90) {
    return {
      tierKey: "below_90",
      tierName: "Below 90 Days",
      severity: "Notice",
      daysLeft,
      overdueDays: 0,
      badgeText: `< 90d (${daysLeft}d left)`,
      color: "#0284c7",
      bg: "#e0f2fe",
      border: "#bae6fd",
      isAlert: true
    };
  }
  return {
    tierKey: "healthy",
    tierName: "Valid Stock",
    severity: "Normal",
    daysLeft,
    overdueDays: 0,
    badgeText: `Valid (${daysLeft}d left)`,
    color: "#059669",
    bg: "#ecfdf5",
    border: "#a7f3d0",
    isAlert: false
  };
}

function mapAlertFromDb(r) {
  return {
    id: r.id,
    title: r.description || r.title || "Inventory Alert",
    description: r.description || r.title || "Inventory Alert",
    type: r.alert_type || r.type || r.alertType || "Low Stock Alert",
    alertType: r.alert_type || r.alertType || r.type || "Low Stock Alert",
    materialName: r.item_ref || r.materialName || r.itemRef || "",
    itemRef: r.item_ref || r.itemRef || "",
    batchNo: r.batch_no || r.batchNo || "",
    plantLocation: r.plant_location || r.plantLocation || "",
    severity: r.severity || "Medium",
    currentVal: r.current_val || r.currentVal || 0,
    thresholdVal: r.threshold_val || r.thresholdVal || 0,
    expiryDaysRemaining: Number(r.expiry_days_remaining ?? r.expiryDaysRemaining ?? 0),
    actionRequired: r.action_taken || r.actionRequired || r.actionTaken || "",
    actionTaken: r.action_taken || r.actionTaken || "",
    status: r.status || "Active",
    resolutionNotes: r.resolution_notes || r.resolutionNotes || "",
    timestamp: r.timestamp || new Date().toISOString().replace("T", " ").slice(0, 16)
  };
}

function normalizeAlertPayload(item) {
  return {
    alertType: item.alertType || item.type || "",
    itemRef: item.itemRef || item.materialName || "",
    description: item.description || item.title || "",
    plantLocation: item.plantLocation || "",
    severity: item.severity || "",
    expiryDaysRemaining: Number(item.expiryDaysRemaining ?? 0),
    actionTaken: item.actionTaken || item.actionRequired || "",
    timestamp: item.timestamp || "",
    status: item.status || "",
    batchNo: item.batchNo || "",
    currentVal: String(item.currentVal ?? ""),
    thresholdVal: String(item.thresholdVal ?? ""),
    resolutionNotes: item.resolutionNotes || ""
  };
}

const alertsCrud = createInventoryCrud("alerts", mapAlertFromDb, normalizeAlertPayload);
export const getStockAlerts = alertsCrud.getAll;
export const saveStockAlert = alertsCrud.save;
export const deleteStockAlert = alertsCrud.remove;

// ─────────────────────────────────────────────────────────────────────────────
// 7. WAREHOUSE & WEIGHBRIDGE (inventory_weighbridge)
// ─────────────────────────────────────────────────────────────────────────────
function mapWeighbridgeFromDb(r) {
  const tareRaw = r.tare_weight ?? r.tareWeightKg ?? r.tareWeight;
  const netRaw = r.net_weight ?? r.netWeightKg ?? r.netWeight;
  return {
    id: r.id,
    slipNo: r.slip_no || r.slipNo || "",
    slip_no: r.slip_no || r.slipNo || "",
    vehicleNo: r.vehicle_no || r.vehicleNo || "",
    vehicle_no: r.vehicle_no || r.vehicleNo || "",
    transporter: r.transporter_name || r.transporter || r.transporterName || "",
    transporterName: r.transporter_name || r.transporterName || "",
    driverName: r.driver_name || r.driverName || "",
    driverPhone: r.driver_phone || r.driverPhone || "",
    materialName: r.material_type || r.materialName || r.materialType || "",
    materialType: r.material_type || r.materialType || "",
    moisturePercent: r.moisture_percent ?? r.moisturePercent ?? r.moistureContent ?? "",
    date: r.date || r.slip_date || r.slipDate || "",
    grossWeightKg: Number(r.gross_weight ?? r.grossWeightKg ?? r.grossWeight ?? 0),
    grossWeight: Number(r.gross_weight ?? r.grossWeight ?? r.grossWeightKg ?? 0),
    tareWeightKg: tareRaw !== null && tareRaw !== undefined ? Number(tareRaw) : null,
    tareWeight: tareRaw !== null && tareRaw !== undefined ? Number(tareRaw) : null,
    netWeightKg: netRaw !== null && netRaw !== undefined ? Number(netRaw) : null,
    netWeight: netRaw !== null && netRaw !== undefined ? Number(netRaw) : null,
    uom: r.uom || "Kg",
    weighbridgeOperator: r.weighbridge_operator || r.weighbridgeOperator || "",
    inTime: r.time_in || r.inTime || r.timeIn || "",
    timeIn: r.time_in || r.timeIn || "",
    outTime: r.time_out || r.outTime || r.timeOut || "",
    timeOut: r.time_out || r.timeOut || "",
    status: r.status || "Gross Weighed (Pending Tare)",
    warehouseZone: r.warehouse_zone || r.warehouseZone || "",
    supplier: r.supplier || "",
    netDryWeightKg: r.net_dry_weight ?? r.netDryWeightKg ?? null,
    plantLocation: r.plant_location || r.plantLocation || "",
    notes: r.notes || ""
  };
}

function normalizeWeighbridgePayload(item) {
  const net = Number(item.netWeightKg ?? item.netWeight ?? 0) || 0;
  const moisture = Number(item.moisturePercent ?? item.moistureContent ?? 0) || 0;
  return {
    vehicleNo: item.vehicleNo || "",
    transporterName: item.transporterName || item.transporter || "",
    driverName: item.driverName || "",
    driverPhone: item.driverPhone || "",
    supplier: item.supplier || "",
    warehouseZone: item.warehouseZone || "",
    materialType: item.materialType || item.materialName || "",
    grossWeight: Number(item.grossWeightKg ?? item.grossWeight ?? 0) || 0,
    tareWeight: Number(item.tareWeightKg ?? item.tareWeight ?? 0) || 0,
    netWeight: net,
    moisturePercent: Number(item.moisturePercent ?? item.moistureContent ?? 0) || 0,
    netDryWeightKg: item.netDryWeightKg != null ? Number(item.netDryWeightKg) : Math.round(net * (1 - moisture / 100) * 100) / 100,
    uom: item.uom || "Kg",
    weighbridgeOperator: item.weighbridgeOperator || "",
    timeIn: item.inTime || item.timeIn || "",
    timeOut: item.outTime || item.timeOut || "",
    date: item.date || "",
    notes: item.notes || "",
    status: item.status || "",
    plantLocation: item.plantLocation || ""
  };
}

const weighbridgeCrud = createInventoryCrud("weighbridge", mapWeighbridgeFromDb, normalizeWeighbridgePayload);
export const getWeighbridgeSlips = weighbridgeCrud.getAll;
export const saveWeighbridgeSlip = weighbridgeCrud.save;
export const deleteWeighbridgeSlip = weighbridgeCrud.remove;

// ─────────────────────────────────────────────────────────────────────────────
// 8. MULTI-TIER VENDORS (inventory_vendors)
// ─────────────────────────────────────────────────────────────────────────────
function mapVendorFromDb(r) {
  const rating = Number(r.rating ?? r.ratingStars ?? 0);
  const rawTier = String(r.tier ?? "").trim();
  const tierNumber = rawTier.match(/^(?:tier\s*)?(1|2|3)$/i)?.[1];
  const tier = tierNumber
    ? ({
        1: "Tier 1 - Strategic EPC / OEM",
        2: "Tier 2 - Equipment / Fabricator",
        3: "Tier 3 - Feedstock & Consumables"
      }[tierNumber])
    : rawTier;
  const rawSlaStatus = String(r.sla_status ?? r.slaStatus ?? "").trim();
  const slaStatus = /satisfactory/i.test(rawSlaStatus)
    ? "Satisfactory"
    : /review/i.test(rawSlaStatus)
    ? "Review Required"
    : /breach/i.test(rawSlaStatus)
    ? "Breach Penalty"
    : /compliant/i.test(rawSlaStatus)
    ? "100% Compliant"
    : rawSlaStatus;
  return {
    id: r.id,
    vendorCode: r.vendor_code || r.vendorCode || r.code || "",
    vendor_code: r.vendor_code || r.vendorCode || r.code || "",
    name: r.vendor_name || r.name || r.vendorName || "",
    vendorName: r.vendor_name || r.vendorName || r.name || "",
    tier,
    category: r.category || "",
    plantLocation: r.plant_location || r.plantLocation || "",
    contactPerson: r.contact_person || r.contactPerson || "",
    phone: r.phone || "",
    email: r.email || "",
    gstin: r.gstin || "",
    panNo: r.pan || r.panNo || "",
    pan: r.pan || r.panNo || "",
    udyamRegNo: r.udyam_reg_no || r.udyamRegNo || "",
    msmeStatus: r.msme_status || r.msmeStatus || "",
    ratingStars: rating,
    rating,
    paymentTerms: r.payment_terms || r.paymentTerms || "",
    creditLimit: Number(r.credit_limit ?? r.creditLimit ?? 0),
    contractValue: r.contract_value || r.contractValue || "",
    slaStatus,
    onTimeDeliveryRate: Number(r.on_time_delivery_rate ?? r.onTimeDeliveryRate ?? 0),
    qualityAcceptanceRate: Number(r.quality_acceptance_rate ?? r.qualityAcceptanceRate ?? 0),
    performanceGrade: r.performance_grade || r.performanceGrade || "",
    address: r.address || "",
    activeContractRef: r.active_contract_ref || r.activeContractRef || "",
    contractStartDate: r.contract_start_date || r.contractStartDate || "",
    contractEndDate: r.contract_end_date || r.contractEndDate || "",
    slaResponseHours: r.sla_response_hours ?? r.slaResponseHours ?? "",
    notes: r.notes || ""
  };
}

/** Sends only canonical vendor fields. In particular the edited `name`
 *  (Company Legal Name) and `panNo` (PAN) are sent without their stale
 *  alias copies (`vendorName`, `pan`, `vendor_code`, `code`) that used to
 *  overwrite the new values on the backend during JSON deserialization. */
function normalizeVendorPayload(item) {
  return {
    vendorCode: item.vendorCode || item.vendor_code || item.code || "",
    name: item.name || item.vendorName || "",
    tier: item.tier || "",
    category: item.category || "",
    plantLocation: item.plantLocation || item.plant_location || "",
    contactPerson: item.contactPerson || item.contact_person || "",
    phone: item.phone || "",
    email: item.email || "",
    gstin: item.gstin || "",
    panNo: item.panNo || item.pan || "",
    udyamRegNo: item.udyamRegNo || item.udyam_reg_no || "",
    msmeStatus: item.msmeStatus || item.msme_status || "",
    rating: Number(item.rating ?? item.ratingStars ?? 0),
    paymentTerms: item.paymentTerms || item.payment_terms || "",
    creditLimit: Number(item.creditLimit ?? 0),
    contractValue: item.contractValue || "",
    slaStatus: item.slaStatus || item.sla_status || "",
    slaResponseHours: item.slaResponseHours === "" || item.slaResponseHours === null || item.slaResponseHours === undefined
      ? null
      : Number(item.slaResponseHours),
    onTimeDeliveryRate: Number(item.onTimeDeliveryRate ?? 0),
    qualityAcceptanceRate: Number(item.qualityAcceptanceRate ?? 0),
    performanceGrade: item.performanceGrade || item.performance_grade || "",
    address: item.address || "",
    activeContractRef: item.activeContractRef || item.active_contract_ref || "",
    contractStartDate: item.contractStartDate || item.contract_start_date || "",
    contractEndDate: item.contractEndDate || item.contract_end_date || "",
    notes: item.notes || ""
  };
}

const vendorsCrud = createInventoryCrud("vendors", mapVendorFromDb, normalizeVendorPayload);
export const getInventoryVendors = vendorsCrud.getAll;
export const saveInventoryVendor = vendorsCrud.save;
export const deleteInventoryVendor = vendorsCrud.remove;
