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
    @Autowired private VisitorAppointmentRepository visitorAppointmentRepo;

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

    private <T> List<T> scopeFilter(List<T> items, PlantScopeService.Scope scope, Function<T, String> plantExtractor) {
        if (!plantScopeService.requiresFiltering(scope)) {
            return items;
        }
        List<T> out = new ArrayList<>();
        for (T item : items) {
            if (plantScopeService.isPlantMatch(plantExtractor.apply(item), scope)) {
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
        PlantScopeService.Scope targetScope = plantScopeService.resolveScope(plantLocation);
        String targetPlant = plantScopeService.describeScope(targetScope);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("scope", isAllScope ? "ALL" : "PLANT");
        result.put("effectivePlant", targetPlant);
        result.put("totalPlants", plantRepository.count());

        // 1. INVENTORY
        List<InventoryItem> agriItems = scopeFilter(inventoryItemRepo.findAll(), targetScope, InventoryItem::getPlantLocation);
        List<InventoryCivilBom> civilBoms = scopeFilter(civilBomRepo.findAll(), targetScope, InventoryCivilBom::getPlantLocation);
        List<InventoryFastener> fasteners = scopeFilter(fastenerRepo.findAll(), targetScope, InventoryFastener::getPlantLocation);
        List<InventoryPiping> piping = scopeFilter(pipingRepo.findAll(), targetScope, InventoryPiping::getPlantLocation);
        List<InventoryWarranty> warranties = scopeFilter(warrantyRepo.findAll(), targetScope, InventoryWarranty::getPlantLocation);
        List<InventoryAlert> alerts = scopeFilter(alertRepo.findAll(), targetScope, InventoryAlert::getPlantLocation);
        List<InventoryWeighbridge> wbSlips = scopeFilter(weighbridgeRepo.findAll(), targetScope, InventoryWeighbridge::getPlantLocation);
        List<InventoryVendor> vendors = scopeFilter(vendorRepo.findAll(), targetScope, InventoryVendor::getPlantLocation);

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
        List<VisitorRecord> visitors = scopeFilter(visitorRecordRepo.findAll(), targetScope, VisitorRecord::getPlantLocation);
        List<VisitorVehicle> visitorVehicles = scopeFilter(visitorVehicleRepo.findAll(), targetScope, VisitorVehicle::getPlantLocation);
        List<VisitorRequest> visitorRequests = scopeFilter(visitorRequestRepo.findAll(), targetScope, VisitorRequest::getPlantLocation);

        // Count definitions mirror VisitorDashboard.jsx exactly so the Admin
        // Dashboard card and the Visitor module agree for the same scope
        // (BN-QA-299): inside = Checked-In/Inside/Inside Plant; pending =
        // records + visit requests + appointments awaiting approval.
        java.util.function.Function<String, String> normStatus = s -> s == null ? ""
                : s.toLowerCase(Locale.ROOT).replaceAll("[_-]+", " ").trim();
        long checkedInVisitors = visitors.stream().filter(v -> {
            String st = normStatus.apply(v.getStatus());
            return st.equals("checked in") || st.equals("inside") || st.equals("inside plant");
        }).count();
        List<VisitorAppointment> visitorAppointments = scopeFilter(visitorAppointmentRepo.findAll(), targetScope, VisitorAppointment::getPlantLocation);
        long pendingVisitors = visitors.stream().filter(v -> {
                    String st = normStatus.apply(v.getStatus());
                    return st.equals("pending approval") || st.equals("under review");
                }).count()
                + visitorRequests.stream().filter(r -> {
                    String st = normStatus.apply(r.getStatus());
                    return st.equals("pending approval") || st.equals("under review");
                }).count()
                + visitorAppointments.stream().filter(a -> {
                    String st = normStatus.apply(a.getStatus());
                    return st.equals("pending approval") || st.equals("under review") || st.equals("pending");
                }).count();
        long overdueVisitors = visitors.stream().filter(v -> {
            String st = normStatus.apply(v.getStatus());
            boolean isInside = st.equals("checked in") || st.equals("inside") || st.equals("inside plant");
            return Boolean.TRUE.equals(v.getIsOverdue()) || st.equals("overdue")
                    || (isInside && v.getOverdueMinutes() != null && v.getOverdueMinutes() > 0);
        }).count();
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
        List<ProcurementSupplier> suppliers = scopeFilter(supplierRepo.findAll(), targetScope, ProcurementSupplier::getPlantFacility);
        List<PurchaseRequisition> prs = scopeFilter(requisitionRepo.findAll(), targetScope, PurchaseRequisition::getPlantFacility);
        List<PurchaseOrder> pos = scopeFilter(purchaseOrderRepo.findAll(), targetScope, PurchaseOrder::getPlantFacility);
        List<DeliveryNote> grns = scopeFilter(deliveryNoteRepo.findAll(), targetScope, DeliveryNote::getPlantFacility);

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
        List<MachineryAsset> assets = scopeFilter(machineryAssetRepo.findAll(), targetScope, MachineryAsset::getFacility);
        List<MaintenanceSchedule> schedules = scopeFilter(scheduleRepo.findAll(), targetScope, MaintenanceSchedule::getFacility);
        List<BreakdownIncident> incidents = scopeFilter(incidentRepo.findAll(), targetScope, BreakdownIncident::getFacility);
        List<ServicingCostLog> costs = scopeFilter(costLogRepo.findAll(), targetScope, ServicingCostLog::getFacility);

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
        List<VehicleTripSheet> trips = scopeFilter(tripSheetRepo.findAll(), targetScope, VehicleTripSheet::getPlantLocation);
        List<FleetDriver> drivers = scopeFilter(driverRepo.findAll(), targetScope, FleetDriver::getPlantLocation);
        List<LogisticsWeighbridgeSlip> logWeighbridge = scopeFilter(logisticsWeighbridgeRepo.findAll(), targetScope, LogisticsWeighbridgeSlip::getPlantLocation);
        List<RouteCorridor> routes = scopeFilter(routeCorridorRepo.findAll(), targetScope, RouteCorridor::getPlantLocation);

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
        // Per-status breakdown for the Trip Execution Breakdown donut
        // (BN-QA-291): keys exactly {name, value}, grouped case-insensitively.
        Map<String, Map<String, Object>> breakdownByKey = new LinkedHashMap<>();
        for (VehicleTripSheet trip : trips) {
            String raw = trip.getStatus() == null ? "" : trip.getStatus().trim();
            String key = raw.toLowerCase(Locale.ROOT);
            Map<String, Object> slice = breakdownByKey.computeIfAbsent(key, k -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("name", raw.isEmpty() ? "Dispatched / En Route" : raw);
                m.put("value", 0);
                return m;
            });
            slice.put("value", ((Number) slice.get("value")).intValue() + 1);
        }
        dispatchMap.put("tripStatusBreakdown", new ArrayList<>(breakdownByKey.values()));
        result.put("dispatchLogistics", dispatchMap);

        // 6. HARVESTING
        List<HarvestBatch> batches = scopeFilter(harvestBatchRepo.findAll(), targetScope, HarvestBatch::getPlantLocation);
        List<PlantationParcel> parcels = scopeFilter(parcelRepo.findAll(), targetScope, PlantationParcel::getPlantLocation);
        List<HarvestMachinery> fleet = scopeFilter(harvestMachineryRepo.findAll(), targetScope, HarvestMachinery::getPlantLocation);
        List<SilageBunker> bunkers = scopeFilter(bunkerRepo.findAll(), targetScope, SilageBunker::getPlantLocation);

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
        List<DprRecord> dprs = scopeFilter(dprRepo.findAll(), targetScope, d ->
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
