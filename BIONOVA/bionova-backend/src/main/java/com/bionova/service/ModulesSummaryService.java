package com.bionova.service;

import com.bionova.entity.assetmaintenance.*;
import com.bionova.entity.dispatchlogistics.*;
import com.bionova.entity.dpr.DprRecord;
import com.bionova.entity.harvesting.*;
import com.bionova.entity.inventory.*;
import com.bionova.entity.procurement.*;
import com.bionova.entity.visitor.*;
import com.bionova.repository.PlantRepository;
import com.bionova.repository.assetmaintenance.*;
import com.bionova.repository.dispatchlogistics.*;
import com.bionova.repository.dpr.DprRecordRepository;
import com.bionova.repository.harvesting.*;
import com.bionova.repository.inventory.*;
import com.bionova.repository.procurement.*;
import com.bionova.repository.visitor.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;

@Service
public class ModulesSummaryService {

    @Autowired private PlantScopeService plantScopeService;
    @Autowired private PlantRepository plantRepository;

    // Inventory
    @Autowired private InventoryItemRepository inventoryItemRepo;
    @Autowired private InventoryCivilBomRepository civilBomRepo;
    @Autowired private InventoryFastenerRepository fastenerRepo;
    @Autowired private InventoryPipingRepository pipingRepo;
    @Autowired private InventoryWarrantyRepository warrantyRepo;
    @Autowired private InventoryAlertRepository alertRepo;
    @Autowired private InventoryWeighbridgeRepository weighbridgeRepo;
    @Autowired private InventoryVendorRepository vendorRepo;

    // Visitor Management
    @Autowired private VisitorRecordRepository visitorRecordRepo;
    @Autowired private VisitorVehicleRepository visitorVehicleRepo;
    @Autowired private VisitorRequestRepository visitorRequestRepo;

    // Procurement
    @Autowired private ProcurementSupplierRepository supplierRepo;
    @Autowired private PurchaseRequisitionRepository requisitionRepo;
    @Autowired private PurchaseOrderRepository purchaseOrderRepo;
    @Autowired private DeliveryNoteRepository deliveryNoteRepo;

    // Asset Maintenance (CMMS)
    @Autowired private MachineryAssetRepository machineryAssetRepo;
    @Autowired private MaintenanceScheduleRepository scheduleRepo;
    @Autowired private BreakdownIncidentRepository incidentRepo;
    @Autowired private ServicingCostLogRepository costLogRepo;

    // Dispatch & Logistics
    @Autowired private VehicleTripSheetRepository tripSheetRepo;
    @Autowired private FleetDriverRepository driverRepo;
    @Autowired private LogisticsWeighbridgeSlipRepository logisticsWeighbridgeRepo;
    @Autowired private RouteCorridorRepository routeCorridorRepo;

    // Harvesting
    @Autowired private HarvestBatchRepository harvestBatchRepo;
    @Autowired private PlantationParcelRepository parcelRepo;
    @Autowired private HarvestMachineryRepository harvestMachineryRepo;
    @Autowired private SilageBunkerRepository bunkerRepo;

    // DPR
    @Autowired private DprRecordRepository dprRepo;

    private <T> List<T> scopeFilter(List<T> items, String targetPlant, Function<T, String> plantExtractor) {
        if (targetPlant == null || targetPlant.isBlank()) {
            return items;
        }
        List<T> out = new ArrayList<>();
        for (T item : items) {
            if (plantScopeService.isPlantMatch(plantExtractor.apply(item), targetPlant)) {
                out.add(item);
            }
        }
        return out;
    }

    private boolean isWithin90DaysOrExpired(String dateStr) {
        if (dateStr == null || dateStr.isBlank() || "N/A".equalsIgnoreCase(dateStr.trim())) {
            return false;
        }
        try {
            String clean = dateStr.trim().split("T")[0];
            LocalDate expDate = LocalDate.parse(clean);
            long daysLeft = ChronoUnit.DAYS.between(LocalDate.now(), expDate);
            return daysLeft <= 90;
        } catch (Exception e) {
            return false;
        }
    }

    public Map<String, Object> getModulesSummary(String scope, String plantLocation) {
        boolean isAllScope = "ALL".equalsIgnoreCase(scope);
        String targetPlant = isAllScope ? null : plantScopeService.getEffectivePlant(plantLocation);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("scope", isAllScope ? "ALL" : "PLANT");
        result.put("effectivePlant", targetPlant != null ? targetPlant : "All Plants");
        result.put("totalPlants", plantRepository.count());

        // 1. INVENTORY
        List<InventoryItem> agriItems = scopeFilter(inventoryItemRepo.findAll(), targetPlant, InventoryItem::getPlantLocation);
        List<InventoryCivilBom> civilBoms = scopeFilter(civilBomRepo.findAll(), targetPlant, InventoryCivilBom::getPlantLocation);
        List<InventoryFastener> fasteners = scopeFilter(fastenerRepo.findAll(), targetPlant, InventoryFastener::getPlantLocation);
        List<InventoryPiping> piping = scopeFilter(pipingRepo.findAll(), targetPlant, InventoryPiping::getPlantLocation);
        List<InventoryWarranty> warranties = scopeFilter(warrantyRepo.findAll(), targetPlant, InventoryWarranty::getPlantLocation);
        List<InventoryAlert> alerts = scopeFilter(alertRepo.findAll(), targetPlant, InventoryAlert::getPlantLocation);
        List<InventoryWeighbridge> wbSlips = scopeFilter(weighbridgeRepo.findAll(), targetPlant, InventoryWeighbridge::getPlantLocation);
        List<InventoryVendor> vendors = scopeFilter(vendorRepo.findAll(), targetPlant, InventoryVendor::getPlantLocation);

        double agriVal = agriItems.stream().mapToDouble(i ->
                (i.getCurrentStock() != null ? i.getCurrentStock() : 0.0) * (i.getUnitCost() != null ? i.getUnitCost() : 0.0)
        ).sum();
        double civilVal = civilBoms.stream().mapToDouble(c -> {
            double p = c.getPlannedQty() != null ? c.getPlannedQty() : 0.0;
            double i = c.getIssuedQty() != null ? c.getIssuedQty() : 0.0;
            double cost = c.getCostPerUnit() != null ? c.getCostPerUnit() : 0.0;
            return Math.max(0.0, p - i) * cost;
        }).sum();
        double fastenerVal = fasteners.stream().mapToDouble(f ->
                (f.getInStock() != null ? f.getInStock() : 0) * 85.0
        ).sum();
        double pipingVal = piping.stream().mapToDouble(p ->
                (p.getStockQty() != null ? p.getStockQty() : 0) * 45000.0
        ).sum();

        long lowStockAgri = agriItems.stream().filter(i ->
                (i.getCurrentStock() != null ? i.getCurrentStock() : 0.0) <= (i.getReorderThreshold() != null ? i.getReorderThreshold() : 0.0)
        ).count();
        long lowStockFast = fasteners.stream().filter(f ->
                (f.getInStock() != null ? f.getInStock() : 0) <= (f.getReorderLevel() != null ? f.getReorderLevel() : 0)
        ).count();
        long lowStockPip = piping.stream().filter(p ->
                (p.getStockQty() != null ? p.getStockQty() : 0) <= (p.getReorderPoint() != null ? p.getReorderPoint() : 0)
        ).count();

        Set<String> dynamicExpiryKeys = new HashSet<>();
        long dynamicExpiryCount = 0;
        for (InventoryItem item : agriItems) {
            if (isWithin90DaysOrExpired(item.getExpiryDate())) {
                dynamicExpiryCount++;
                String mat = item.getName() != null ? item.getName().trim().toLowerCase() : "";
                String plt = item.getPlantLocation() != null ? item.getPlantLocation().trim().toLowerCase() : "";
                dynamicExpiryKeys.add(mat + "|" + plt);
            }
        }
        long manualActiveAlerts = alerts.stream().filter(a -> {
            if ("Batch Expiry Alert".equalsIgnoreCase(a.getAlertType())) {
                String mat = a.getItemRef() != null ? a.getItemRef().trim().toLowerCase() : "";
                String plt = a.getPlantLocation() != null ? a.getPlantLocation().trim().toLowerCase() : "";
                if (dynamicExpiryKeys.contains(mat + "|" + plt)) return false;
            }
            return true;
        }).count();

        double wbNetMT = wbSlips.stream()
                .filter(s -> "Completed".equalsIgnoreCase(s.getStatus()))
                .mapToDouble(s -> (s.getNetWeight() != null ? s.getNetWeight() : 0.0) / 1000.0)
                .sum();
        long pendingTare = wbSlips.stream()
                .filter(s -> s.getStatus() != null && s.getStatus().toLowerCase().contains("pending"))
                .count();

        Map<String, Object> invMap = new LinkedHashMap<>();
        invMap.put("totalSkus", agriItems.size() + civilBoms.size() + fasteners.size() + piping.size());
        invMap.put("agriCount", agriItems.size());
        invMap.put("civilCount", civilBoms.size());
        invMap.put("fastenersCount", fasteners.size());
        invMap.put("pipingCount", piping.size());
        invMap.put("estimatedStockValueInr", Math.round(agriVal + civilVal + fastenerVal + pipingVal));
        invMap.put("activeAlerts", manualActiveAlerts + dynamicExpiryCount);
        invMap.put("lowStockCount", lowStockAgri + lowStockFast + lowStockPip);
        invMap.put("weighbridgeNetMT", Math.round(wbNetMT * 10.0) / 10.0);
        invMap.put("pendingTare", pendingTare);
        invMap.put("warrantyCount", warranties.size());
        invMap.put("vendorCount", vendors.size());
        result.put("inventory", invMap);

        // 2. VISITOR MANAGEMENT
        List<VisitorRecord> visitors = scopeFilter(visitorRecordRepo.findAll(), targetPlant, VisitorRecord::getPlantLocation);
        List<VisitorVehicle> visitorVehicles = scopeFilter(visitorVehicleRepo.findAll(), targetPlant, VisitorVehicle::getPlantLocation);
        List<VisitorRequest> visitorRequests = scopeFilter(visitorRequestRepo.findAll(), targetPlant, VisitorRequest::getPlantLocation);

        long checkedInVisitors = visitors.stream().filter(v -> "Checked-In".equalsIgnoreCase(v.getStatus())).count();
        long pendingVisitors = visitors.stream().filter(v -> "Pending Approval".equalsIgnoreCase(v.getStatus())).count();
        long overdueVisitors = visitors.stream().filter(v ->
                Boolean.TRUE.equals(v.getIsOverdue()) || ("Checked-In".equalsIgnoreCase(v.getStatus()) && v.getOverdueMinutes() != null && v.getOverdueMinutes() > 0)
        ).count();
        long vehiclesInside = visitorVehicles.stream().filter(v ->
                v.getStatus() != null && v.getStatus().toLowerCase().contains("inside")
        ).count();

        Map<String, Object> visMap = new LinkedHashMap<>();
        visMap.put("totalVisitors", visitors.size());
        visMap.put("checkedIn", checkedInVisitors);
        visMap.put("pendingApprovals", pendingVisitors);
        visMap.put("overdue", overdueVisitors);
        visMap.put("vehiclesInside", vehiclesInside);
        visMap.put("visitRequests", visitorRequests.size());
        result.put("visitors", visMap);

        // 3. PROCUREMENT
        List<ProcurementSupplier> suppliers = scopeFilter(supplierRepo.findAll(), targetPlant, ProcurementSupplier::getPlantFacility);
        List<PurchaseRequisition> prs = scopeFilter(requisitionRepo.findAll(), targetPlant, PurchaseRequisition::getPlantFacility);
        List<PurchaseOrder> pos = scopeFilter(purchaseOrderRepo.findAll(), targetPlant, PurchaseOrder::getPlantFacility);
        List<DeliveryNote> grns = scopeFilter(deliveryNoteRepo.findAll(), targetPlant, DeliveryNote::getPlantFacility);

        double totalPoSpend = pos.stream().mapToDouble(p -> p.getTotalAmount() != null ? p.getTotalAmount() : 0.0).sum();
        long pendingPrs = prs.stream().filter(r -> "Pending Approval".equalsIgnoreCase(r.getStatus())).count();
        long activeSuppliers = suppliers.stream().filter(s -> "Active".equalsIgnoreCase(s.getStatus())).count();

        Map<String, Object> procMap = new LinkedHashMap<>();
        procMap.put("totalPOs", pos.size());
        procMap.put("totalPoSpendInr", Math.round(totalPoSpend));
        procMap.put("pendingPRs", pendingPrs);
        procMap.put("totalPRs", prs.size());
        procMap.put("activeSuppliers", activeSuppliers);
        procMap.put("totalGRNs", grns.size());
        result.put("procurement", procMap);

        // 4. ASSET MAINTENANCE (CMMS)
        List<MachineryAsset> assets = scopeFilter(machineryAssetRepo.findAll(), targetPlant, MachineryAsset::getFacility);
        List<MaintenanceSchedule> schedules = scopeFilter(scheduleRepo.findAll(), targetPlant, MaintenanceSchedule::getFacility);
        List<BreakdownIncident> incidents = scopeFilter(incidentRepo.findAll(), targetPlant, BreakdownIncident::getFacility);
        List<ServicingCostLog> costs = scopeFilter(costLogRepo.findAll(), targetPlant, ServicingCostLog::getFacility);

        long operationalAssets = assets.stream().filter(a -> "Operational".equalsIgnoreCase(a.getOperatingStatus())).count();
        long activeBreakdowns = incidents.stream().filter(i ->
                !"Closed".equalsIgnoreCase(i.getStatus()) && !"Resolved".equalsIgnoreCase(i.getStatus())
        ).count();
        long upcomingPM = schedules.stream().filter(s ->
                "Upcoming".equalsIgnoreCase(s.getStatus()) || "Due".equalsIgnoreCase(s.getStatus())
        ).count();
        double totalCmmsCost = costs.stream().mapToDouble(c -> c.getTotalCost() != null ? c.getTotalCost() : 0.0).sum();

        Map<String, Object> cmmsMap = new LinkedHashMap<>();
        cmmsMap.put("totalAssets", assets.size());
        cmmsMap.put("operationalAssets", operationalAssets);
        cmmsMap.put("activeBreakdowns", activeBreakdowns);
        cmmsMap.put("upcomingPM", upcomingPM);
        cmmsMap.put("totalServicingCostInr", Math.round(totalCmmsCost));
        result.put("assetMaintenance", cmmsMap);

        // 5. DISPATCH & LOGISTICS
        List<VehicleTripSheet> trips = scopeFilter(tripSheetRepo.findAll(), targetPlant, VehicleTripSheet::getPlantLocation);
        List<FleetDriver> drivers = scopeFilter(driverRepo.findAll(), targetPlant, FleetDriver::getPlantLocation);
        List<LogisticsWeighbridgeSlip> logWeighbridge = scopeFilter(logisticsWeighbridgeRepo.findAll(), targetPlant, LogisticsWeighbridgeSlip::getPlantLocation);
        List<RouteCorridor> routes = scopeFilter(routeCorridorRepo.findAll(), targetPlant, RouteCorridor::getPlantLocation);

        long activeTransitTrips = trips.stream().filter(t ->
                t.getStatus() != null && (t.getStatus().toLowerCase().contains("transit") || t.getStatus().toLowerCase().contains("route") || t.getStatus().toLowerCase().contains("dispatch"))
        ).count();
        // Count only explicitly "Available" drivers so this KPI matches the
        // Fleet & Dispatch dashboard (a null duty status is not availability).
        long availableDrivers = drivers.stream().filter(d ->
                "Available".equalsIgnoreCase(d.getDutyStatus())
        ).count();
        double logisticsMT = logWeighbridge.stream().mapToDouble(w ->
                w.getNetWeightMT() != null ? w.getNetWeightMT() : 0.0
        ).sum();

        Map<String, Object> dispatchMap = new LinkedHashMap<>();
        dispatchMap.put("totalTrips", trips.size());
        dispatchMap.put("activeTransitTrips", activeTransitTrips);
        dispatchMap.put("activeRoutes", routes.size());
        dispatchMap.put("totalDrivers", drivers.size());
        dispatchMap.put("availableDrivers", availableDrivers);
        dispatchMap.put("logisticsWeighbridgeMT", Math.round(logisticsMT * 10.0) / 10.0);
        result.put("dispatchLogistics", dispatchMap);

        // 6. HARVESTING
        List<HarvestBatch> batches = scopeFilter(harvestBatchRepo.findAll(), targetPlant, HarvestBatch::getPlantLocation);
        List<PlantationParcel> parcels = scopeFilter(parcelRepo.findAll(), targetPlant, PlantationParcel::getPlantLocation);
        List<HarvestMachinery> fleet = scopeFilter(harvestMachineryRepo.findAll(), targetPlant, HarvestMachinery::getPlantLocation);
        List<SilageBunker> bunkers = scopeFilter(bunkerRepo.findAll(), targetPlant, SilageBunker::getPlantLocation);

        double harvestedMT = batches.stream().mapToDouble(b -> b.getActualHarvestedMT() != null ? b.getActualHarvestedMT() : 0.0).sum();
        long activeHarvests = batches.stream().filter(b ->
                b.getStatus() != null && (b.getStatus().toLowerCase().contains("progress") || b.getStatus().toLowerCase().contains("scheduled"))
        ).count();
        double totalAcreage = parcels.stream().mapToDouble(p -> p.getAreaAcres() != null ? p.getAreaAcres() : 0.0).sum();
        double bunkerReserveMT = bunkers.stream().mapToDouble(b -> b.getCurrentStockMT() != null ? b.getCurrentStockMT() : 0.0).sum();

        Map<String, Object> harvMap = new LinkedHashMap<>();
        harvMap.put("totalBatches", batches.size());
        harvMap.put("harvestedMT", Math.round(harvestedMT * 10.0) / 10.0);
        harvMap.put("activeHarvests", activeHarvests);
        harvMap.put("plantationParcels", parcels.size());
        harvMap.put("totalAcreage", Math.round(totalAcreage * 10.0) / 10.0);
        harvMap.put("machineryFleet", fleet.size());
        harvMap.put("bunkersCount", bunkers.size());
        harvMap.put("bunkerReserveMT", Math.round(bunkerReserveMT * 10.0) / 10.0);
        result.put("harvesting", harvMap);

        // 7. DAILY PROGRESS REPORT (DPR)
        List<DprRecord> dprs = scopeFilter(dprRepo.findAll(), targetPlant, d ->
                (d.getPlantLocation() != null && !d.getPlantLocation().isBlank()) ? d.getPlantLocation() : d.getProjectName()
        );
        long approvedDprs = dprs.stream().filter(d -> "Approved".equalsIgnoreCase(d.getStatus())).count();
        long pendingDprs = dprs.stream().filter(d -> "Pending Approval".equalsIgnoreCase(d.getStatus())).count();
        long returnedDprs = dprs.stream().filter(d ->
                "Returned".equalsIgnoreCase(d.getStatus()) || "Rejected".equalsIgnoreCase(d.getStatus())
        ).count();

        Map<String, Object> dprMap = new LinkedHashMap<>();
        dprMap.put("totalDprs", dprs.size());
        dprMap.put("approvedDprs", approvedDprs);
        dprMap.put("pendingDprs", pendingDprs);
        dprMap.put("returnedDprs", returnedDprs);
        result.put("dpr", dprMap);

        return result;
    }
}
