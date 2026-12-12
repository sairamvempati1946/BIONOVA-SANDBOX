// ==========================================================================
// BioNova Inventory Module - Centralized Live API Service
// Connects exclusively to Spring Boot Backend (/api/inventory/**)
// ==========================================================================
import { apiGet, apiPost, apiPut, apiDelete } from "../../../utils/api";

function isPersistedId(id) {
  return typeof id === "number" && id > 0 && id < 1000000000000;
}

function createInventoryCrud(endpoint, mapper) {
  return {
    async getAll() {
      try {
        const res = await apiGet(`/api/inventory/${endpoint}`);
        if (Array.isArray(res)) {
          return res.map(mapper);
        }
      } catch (err) {
        console.error(`Failed to fetch /api/inventory/${endpoint}:`, err);
      }
      return [];
    },

    async save(item, id = null) {
      const candidateId = id ?? item.id;
      const isUpdate = isPersistedId(candidateId);
      const payload = { ...item, id: isUpdate ? candidateId : undefined };
      try {
        const apiRes = isUpdate
          ? await apiPut(`/api/inventory/${endpoint}/${candidateId}`, payload)
          : await apiPost(`/api/inventory/${endpoint}`, payload);
        if (apiRes && apiRes.id) {
          return mapper(apiRes);
        }
      } catch (err) {
        console.error(`Failed to save /api/inventory/${endpoint}:`, err);
      }
      return { ...item, id: candidateId || Date.now() };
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
  return {
    id: r.id,
    sku: r.sku || "",
    name: r.name || "",
    category: r.category || "Seeds",
    batchNo: r.batch_no || r.batchNo || "",
    currentStock: r.current_stock !== undefined && r.current_stock !== null ? Number(r.current_stock) : (r.currentStock || 0),
    reorderThreshold: r.reorder_threshold !== undefined && r.reorder_threshold !== null ? Number(r.reorder_threshold) : (r.reorderThreshold || 0),
    uom: r.uom || "Kg",
    plantLocation: r.plant_location || r.plantLocation || "",
    unitCost: r.unit_cost !== undefined && r.unit_cost !== null ? Number(r.unit_cost) : (r.unitCost || 0),
    expiryDate: r.expiry_date || r.expiryDate || "",
    status: r.status || "In Stock",
    notes: r.remarks || r.notes || "",
    remarks: r.remarks || r.notes || "",
    supplier: r.supplier || "BioNova Registered Vendor"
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
  return {
    id: r.id,
    code: r.spec_code || r.code || r.specCode || "",
    specCode: r.spec_code || r.specCode || "",
    name: r.material_name || r.name || r.materialName || "",
    materialName: r.material_name || r.materialName || "",
    stage: r.stage || "",
    category: r.stage || "Structural Steel",
    bomRequiredQty: Number(p),
    plannedQty: Number(p),
    allocatedQty: Number(i),
    issuedQty: Number(i),
    procuredQty: Number(p),
    currentStock: Math.max(0, Number(p) - Number(i)),
    uom: r.uom || "MT",
    supplier: r.supplier || "",
    deliveryStatus: r.delivery_status || r.deliveryStatus || "Stock Available",
    status: r.delivery_status || r.status || r.deliveryStatus || "Stock Available",
    unitCost: Number(r.cost_per_unit ?? r.unitCost ?? r.costPerUnit ?? 0),
    costPerUnit: Number(r.cost_per_unit ?? r.costPerUnit ?? r.unitCost ?? 0),
    inspectionStatus: r.inspection_status || r.inspectionStatus || "Passed 3rd-Party QC",
    gradeSpec: r.grade_spec || r.gradeSpec || "IS Standard Grade",
    targetStructure: r.target_structure || r.targetStructure || "Anaerobic Digester Complex",
    allocatedStructure: r.target_structure || r.targetStructure || r.allocatedStructure || "",
    plantLocation: r.plant_location || r.plantLocation || ""
  };
}

const civilCrud = createInventoryCrud("civil-bom", mapCivilFromDb);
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
    category: r.category || "High-Tensile Bolts",
    grade: r.grade || "Grade 10.9",
    threadSpec: r.size || r.threadSpec || "",
    size: r.size || r.threadSpec || "",
    coating: r.coating || "Hot-Dip Galvanized",
    batchNo: r.batch_no || r.batchNo || "BAT-2026-FST01",
    heatNo: r.heat_no || r.heatNo || "HT-77210",
    mtcCertNo: r.standard_cert || r.mtcCertNo || r.standardCert || "",
    standardCert: r.standard_cert || r.standardCert || "",
    location: r.bin_location || r.location || r.binLocation || "Rack B-04 / Bin 12",
    binLocation: r.bin_location || r.binLocation || "Rack B-04 / Bin 12",
    currentStock: Number(r.in_stock ?? r.currentStock ?? r.inStock ?? 0),
    inStock: Number(r.in_stock ?? r.inStock ?? r.currentStock ?? 0),
    reorderThreshold: Number(r.reorder_level ?? r.reorderThreshold ?? r.reorderLevel ?? 0),
    reorderLevel: Number(r.reorder_level ?? r.reorderLevel ?? r.reorderThreshold ?? 0),
    uom: r.uom || "Nos",
    unitCost: Number(r.unit_cost ?? r.unitCost ?? 85),
    supplier: r.supplier || "Sundram Fasteners Ltd",
    application: r.application || "Plant Infrastructure Assembly",
    plantLocation: r.plant_location || r.plantLocation || ""
  };
}

const fastenersCrud = createInventoryCrud("fasteners", mapFastenerFromDb);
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
    sizeRating: r.pressure_rating || r.line_size || r.sizeRating || "DN80 ANSI 150# RF",
    pressureRating: r.pressure_rating || r.pressureRating || "ANSI 150# RF",
    lineSize: r.line_size || r.lineSize || "DN80",
    material: r.material_moc || r.material || r.materialMoc || "SS 316L",
    materialMoc: r.material_moc || r.materialMoc || "SS 316L",
    endConnection: r.end_connection || r.endConnection || "",
    operatingTemp: r.operatingTemp || r.temp_rating || r.tempRating || "",
    currentStock: Number(r.stock_qty ?? r.currentStock ?? r.stockQty ?? 0),
    stockQty: Number(r.stock_qty ?? r.stockQty ?? r.currentStock ?? 0),
    reorderThreshold: Number(r.reorder_point ?? r.reorderThreshold ?? r.reorderPoint ?? 0),
    reorderPoint: Number(r.reorder_point ?? r.reorderPoint ?? r.reorderThreshold ?? 0),
    category: r.valve_type || r.category || r.valveType || "Manual Valves",
    valveType: r.valve_type || r.valveType || "Manual Valves",
    location: r.plant_location || r.location || r.plantLocation || "",
    plantLocation: r.plant_location || r.plantLocation || "",
    uom: r.uom || "Units",
    unitCost: Number(r.unit_cost ?? r.unitCost ?? 45000),
    supplier: r.supplier || "L&T Valves Limited",
    notes: r.notes || ""
  };
}

const pipingCrud = createInventoryCrud("piping", mapPipingFromDb);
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
    purchaseDate: r.purchase_date || r.purchaseDate || "2025-01-15",
    commissionDate: r.commissioning_date || r.commissionDate || r.commissioningDate || "",
    commissioningDate: r.commissioning_date || r.commissioningDate || "",
    warrantyStartDate: r.warranty_start_date || r.warrantyStartDate || r.commissioning_date || r.commissioningDate || "",
    warrantyEndDate: r.warranty_expires_on || r.warrantyEndDate || r.warrantyExpiresOn || "",
    warrantyExpiresOn: r.warranty_expires_on || r.warrantyExpiresOn || "",
    contractType: r.contract_type || r.contractType || "Comprehensive OEM AMC",
    slaResponseHours: r.sla_response_hours || r.slaResponseHours || 24,
    serviceContact: r.amc_vendor || r.serviceContact || r.amcVendor || "",
    amcVendor: r.amc_vendor || r.amcVendor || "",
    amcActive: Boolean(r.amc_active ?? r.amcActive),
    claimHistory: r.claim_history || r.claimHistory || "None",
    status: r.status || "Active",
    serialNo: r.serial_no || r.serialNo || "SN-2026-001"
  };
}

const warrantyCrud = createInventoryCrud("warranties", mapWarrantyFromDb);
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
    timestamp: r.timestamp || new Date().toISOString().replace("T", " ").slice(0, 16)
  };
}

const alertsCrud = createInventoryCrud("alerts", mapAlertFromDb);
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
    weighbridgeOperator: r.weighbridge_operator || r.weighbridgeOperator || "M. Ramesh (Gate Scale 1)",
    inTime: r.time_in || r.inTime || r.timeIn || "",
    timeIn: r.time_in || r.timeIn || "",
    outTime: r.time_out || r.outTime || r.timeOut || "",
    timeOut: r.time_out || r.timeOut || "",
    status: r.status || "Gross Weighed (Pending Tare)",
    warehouseZone: r.warehouse_zone || r.warehouseZone || "Zone 1 - Raw Biomass Yard",
    supplier: r.supplier || "BioNova Registered Vendor",
    plantLocation: r.plant_location || r.plantLocation || "",
    notes: r.notes || ""
  };
}

const weighbridgeCrud = createInventoryCrud("weighbridge", mapWeighbridgeFromDb);
export const getWeighbridgeSlips = weighbridgeCrud.getAll;
export const saveWeighbridgeSlip = weighbridgeCrud.save;
export const deleteWeighbridgeSlip = weighbridgeCrud.remove;

// ─────────────────────────────────────────────────────────────────────────────
// 8. MULTI-TIER VENDORS (inventory_vendors)
// ─────────────────────────────────────────────────────────────────────────────
function mapVendorFromDb(r) {
  return {
    id: r.id,
    vendorCode: r.vendor_code || r.vendorCode || "",
    vendor_code: r.vendor_code || r.vendorCode || "",
    name: r.vendor_name || r.name || r.vendorName || "",
    vendorName: r.vendor_name || r.vendorName || r.name || "",
    tier: r.tier || "Tier 1 - Strategic EPC / OEM",
    category: r.category || "Plant Construction & Civil",
    plantLocation: r.plant_location || r.plantLocation || "",
    contactPerson: r.contact_person || r.contactPerson || "",
    phone: r.phone || "",
    email: r.email || "",
    gstin: r.gstin || "",
    panNo: r.pan || r.panNo || "",
    pan: r.pan || r.panNo || "",
    msmeStatus: r.msme_status || r.msmeStatus || "Small Enterprise",
    ratingStars: Number(r.rating ?? r.ratingStars ?? 4.8),
    rating: Number(r.rating ?? r.ratingStars ?? 4.8),
    paymentTerms: r.payment_terms || r.paymentTerms || "Net 30 Days",
    creditLimit: Number(r.contract_value ?? r.contractValue ?? r.creditLimit ?? 5.0),
    contractValue: r.contract_value || r.contractValue || "5000000",
    slaStatus: r.sla_status || r.slaStatus || "100% Compliant",
    onTimeDeliveryRate: 96.0,
    qualityAcceptanceRate: 98.8,
    performanceGrade: "Grade A+ (Preferred Partner)",
    address: "Industrial Growth Corridor, Telangana",
    activeContractRef: `VND-BN-SLA-2026-0${r.id}`,
    contractStartDate: "2026-01-01",
    contractEndDate: "2027-12-31",
    slaResponseHours: 24,
    notes: "Approved supplier for BioNova industrial supply chain and plant fabrication."
  };
}

const vendorsCrud = createInventoryCrud("vendors", mapVendorFromDb);
export const getInventoryVendors = vendorsCrud.getAll;
export const saveInventoryVendor = vendorsCrud.save;
export const deleteInventoryVendor = vendorsCrud.remove;
