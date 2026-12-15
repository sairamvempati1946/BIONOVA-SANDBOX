package com.bionova.controller;

import com.bionova.entity.assetmaintenance.*;
import com.bionova.entity.dispatchlogistics.DispatchSequenceCounter;
import com.bionova.repository.assetmaintenance.*;
import com.bionova.repository.dispatchlogistics.DispatchSequenceCounterRepository;
import com.bionova.service.PlantScopeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.function.LongSupplier;

@RestController
@RequestMapping("/api/asset-maintenance")
public class AssetMaintenanceController {

    @Autowired
    private MachineryAssetRepository assetRepository;

    @Autowired
    private MaintenanceScheduleRepository scheduleRepository;

    @Autowired
    private BreakdownIncidentRepository incidentRepository;

    @Autowired
    private ServicingCostLogRepository costLogRepository;

    @Autowired
    private PlantScopeService plantScopeService;

    @Autowired
    private DispatchSequenceCounterRepository sequenceCounterRepository;

    private static ResponseEntity<?> badRequest(String message) {
        return ResponseEntity.badRequest().body(java.util.Map.of("message", message));
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static long trailingSequence(String value) {
        if (value == null) return 0L;
        var matcher = java.util.regex.Pattern.compile("(\\d+)$").matcher(value.trim());
        if (!matcher.find()) return 0L;
        try { return Long.parseLong(matcher.group(1)); } catch (Exception e) { return 0L; }
    }

    /** Shared monotonic counter row, seeded from current maxima on first use. */
    private synchronized DispatchSequenceCounter counter() {
        return sequenceCounterRepository.findById(1L).orElseGet(() -> {
            DispatchSequenceCounter counter = new DispatchSequenceCounter();
            counter.setId(1L);
            counter.setAssetSeq(assetRepository.findAll().stream()
                    .mapToLong(a -> trailingSequence(a.getAssetCode())).max().orElse(0L));
            counter.setScheduleSeq(scheduleRepository.findAll().stream()
                    .mapToLong(s -> trailingSequence(s.getScheduleCode())).max().orElse(0L));
            counter.setIncidentSeq(incidentRepository.findAll().stream()
                    .mapToLong(i -> trailingSequence(i.getTicketNumber())).max().orElse(0L));
            counter.setCostSeq(costLogRepository.findAll().stream()
                    .mapToLong(c -> trailingSequence(c.getLogNumber())).max().orElse(0L));
            return sequenceCounterRepository.save(counter);
        });
    }

    private synchronized long nextSeq(java.util.function.Function<DispatchSequenceCounter, Long> getter,
                                      java.util.function.BiConsumer<DispatchSequenceCounter, Long> setter,
                                      LongSupplier seedMax) {
        DispatchSequenceCounter counter = counter();
        long current = getter.apply(counter) == null ? 0L : getter.apply(counter);
        long seeded = seedMax.getAsLong();
        long next = Math.max(current, seeded) + 1;
        setter.accept(counter, next);
        sequenceCounterRepository.save(counter);
        return next;
    }

    private String nextAssetCode() {
        long seq = nextSeq(DispatchSequenceCounter::getAssetSeq, DispatchSequenceCounter::setAssetSeq,
                () -> assetRepository.findAll().stream().mapToLong(a -> trailingSequence(a.getAssetCode())).max().orElse(0L));
        return String.format("AST-%d-%04d", LocalDate.now().getYear(), seq);
    }

    private String nextScheduleCode() {
        long seq = nextSeq(DispatchSequenceCounter::getScheduleSeq, DispatchSequenceCounter::setScheduleSeq,
                () -> scheduleRepository.findAll().stream().mapToLong(s -> trailingSequence(s.getScheduleCode())).max().orElse(0L));
        return String.format("PMS-%d-%04d", LocalDate.now().getYear(), seq);
    }

    private String nextIncidentTicket() {
        long seq = nextSeq(DispatchSequenceCounter::getIncidentSeq, DispatchSequenceCounter::setIncidentSeq,
                () -> incidentRepository.findAll().stream().mapToLong(i -> trailingSequence(i.getTicketNumber())).max().orElse(0L));
        return String.format("INC-%d-%04d", LocalDate.now().getYear(), seq);
    }

    /**
     * Service log codes look like SRV-<TYPE>-YYYYMM-####. The type/month
     * prefix is derived from the asset by the client; the sequence itself is
     * assigned monotonically here so deleted logs never reissue a number.
     */
    private String nextServiceLogCode(String clientCode) {
        String prefix = "SRV-AST-" + java.time.YearMonth.now().toString().replace("-", "");
        if (clientCode != null && clientCode.matches("(?i)^SRV-[A-Z]{3}-\\d{6}-\\d+$")) {
            prefix = clientCode.trim().toUpperCase(java.util.Locale.ROOT);
            prefix = prefix.substring(0, prefix.lastIndexOf('-'));
        }
        long seq = nextSeq(DispatchSequenceCounter::getCostSeq, DispatchSequenceCounter::setCostSeq,
                () -> costLogRepository.findAll().stream().mapToLong(c -> trailingSequence(c.getLogNumber())).max().orElse(0L));
        return String.format("%s-%04d", prefix, seq);
    }

    /** Parses ISO or DD-MM-YYYY into a LocalDate, or null. */
    private static LocalDate tryParseDateFlexible(String value) {
        if (isBlank(value)) return null;
        String clean = value.trim().split("T")[0].trim();
        if (clean.matches("^\\d{2}-\\d{2}-\\d{4}$")) {
            String[] p = clean.split("-");
            try { return LocalDate.of(Integer.parseInt(p[2]), Integer.parseInt(p[1]), Integer.parseInt(p[0])); }
            catch (Exception e) { return null; }
        }
        try { return LocalDate.parse(clean); } catch (Exception e) { return null; }
    }

    private void stampFacility(Object assetLike) {
        // handled inline per-handler below (kept simple for readability)
    }

    // --- Assets ---
    @GetMapping("/assets")
    public List<MachineryAsset> getAssets(@RequestParam(required = false) String facility) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(facility);
        List<MachineryAsset> list = assetRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(a -> plantScopeService.isPlantMatch(a.getFacility(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/assets")
    public ResponseEntity<?> createAsset(@RequestBody MachineryAsset asset) {
        asset.setId(null);
        if (asset.getFacility() == null || asset.getFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) asset.setFacility(userPlant);
        }
        if (asset.getOperatingStatus() == null || asset.getOperatingStatus().isBlank()) {
            asset.setOperatingStatus("Operational");
        }
        // Server is authoritative for the asset tag (never reuse after delete).
        asset.setAssetCode(nextAssetCode());
        return ResponseEntity.ok(assetRepository.save(asset));
    }

    @PutMapping("/assets/{id}")
    public ResponseEntity<MachineryAsset> updateAsset(@PathVariable Long id, @RequestBody MachineryAsset updated) {
        return assetRepository.findById(id).map(existing -> {
            // assetCode is immutable once issued.
            if (updated.getName() != null) existing.setName(updated.getName());
            if (updated.getCategory() != null) existing.setCategory(updated.getCategory());
            if (!isBlank(updated.getFacility())) existing.setFacility(updated.getFacility());
            if (updated.getOemManufacturer() != null) existing.setOemManufacturer(updated.getOemManufacturer());
            if (updated.getModelSerial() != null) existing.setModelSerial(updated.getModelSerial());
            if (updated.getCommissionDate() != null) existing.setCommissionDate(updated.getCommissionDate());
            if (updated.getCriticality() != null) existing.setCriticality(updated.getCriticality());
            if (!isBlank(updated.getOperatingStatus())) existing.setOperatingStatus(updated.getOperatingStatus());
            return ResponseEntity.ok(assetRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/assets/{id}")
    public ResponseEntity<Void> deleteAsset(@PathVariable Long id) {
        if (!assetRepository.existsById(id)) return ResponseEntity.notFound().build();
        assetRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Schedules ---
    @GetMapping("/schedules")
    public List<MaintenanceSchedule> getSchedules(@RequestParam(required = false) String facility) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(facility);
        List<MaintenanceSchedule> list = scheduleRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(s -> plantScopeService.isPlantMatch(s.getFacility(), plantScope))
                    .toList();
        }
        return list;
    }

    private ResponseEntity<?> validateSchedule(MaintenanceSchedule s) {
        if (isBlank(s.getAssetName())) return badRequest("Asset Name is required for a maintenance schedule.");
        if (isBlank(s.getFrequency())) return badRequest("Maintenance Frequency is required.");
        if (isBlank(s.getChecklistItems())) return badRequest("Checklist Items are required.");
        if (isBlank(s.getNextDueDate()) || tryParseDateFlexible(s.getNextDueDate()) == null) {
            return badRequest("Next Due Date is required and must be a valid date (DD-MM-YYYY).");
        }
        if (s.getMeterThresholdHrs() != null && s.getMeterThresholdHrs() < 0) {
            return badRequest("Meter Threshold Hours cannot be negative.");
        }
        return null;
    }

    @PostMapping("/schedules")
    public ResponseEntity<?> createSchedule(@RequestBody MaintenanceSchedule schedule) {
        ResponseEntity<?> validationError = validateSchedule(schedule);
        if (validationError != null) return validationError;
        schedule.setId(null);
        if (schedule.getFacility() == null || schedule.getFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) schedule.setFacility(userPlant);
        }
        schedule.setScheduleCode(nextScheduleCode());
        return ResponseEntity.ok(scheduleRepository.save(schedule));
    }

    @PutMapping("/schedules/{id}")
    public ResponseEntity<?> updateSchedule(@PathVariable Long id, @RequestBody MaintenanceSchedule updated) {
        ResponseEntity<?> validationError = validateSchedule(updated);
        if (validationError != null) return validationError;
        return scheduleRepository.findById(id).map(existing -> {
            // scheduleCode immutable.
            existing.setAssetName(updated.getAssetName());
            if (!isBlank(updated.getFacility())) existing.setFacility(updated.getFacility());
            existing.setFrequency(updated.getFrequency());
            existing.setNextDueDate(updated.getNextDueDate());
            if (updated.getMeterThresholdHrs() != null) existing.setMeterThresholdHrs(updated.getMeterThresholdHrs());
            existing.setChecklistItems(updated.getChecklistItems());
            if (updated.getLeadTechnician() != null) existing.setLeadTechnician(updated.getLeadTechnician());
            if (!isBlank(updated.getStatus())) existing.setStatus(updated.getStatus());
            return ResponseEntity.ok(scheduleRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/schedules/{id}")
    public ResponseEntity<Void> deleteSchedule(@PathVariable Long id) {
        if (!scheduleRepository.existsById(id)) return ResponseEntity.notFound().build();
        scheduleRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Incidents ---
    @GetMapping("/incidents")
    public List<BreakdownIncident> getIncidents(@RequestParam(required = false) String facility) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(facility);
        List<BreakdownIncident> list = incidentRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(i -> plantScopeService.isPlantMatch(i.getFacility(), plantScope))
                    .toList();
        }
        return list;
    }

    private ResponseEntity<?> validateIncident(BreakdownIncident incident) {
        if (isBlank(incident.getAssetName())) return badRequest("Asset Name is required for a breakdown incident.");
        if (isBlank(incident.getSeverity())) return badRequest("Severity is required.");
        if (isBlank(incident.getSymptomDescription())) return badRequest("Symptom / Problem Description is required.");
        if (incident.getDowntimeHours() == null || !Double.isFinite(incident.getDowntimeHours()) || incident.getDowntimeHours() <= 0) {
            return badRequest("Downtime Hours must be greater than 0.");
        }
        return null;
    }

    @PostMapping("/incidents")
    public ResponseEntity<?> createIncident(@RequestBody BreakdownIncident incident) {
        ResponseEntity<?> validationError = validateIncident(incident);
        if (validationError != null) return validationError;
        incident.setId(null);
        if (incident.getFacility() == null || incident.getFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) incident.setFacility(userPlant);
        }
        incident.setTicketNumber(nextIncidentTicket());
        return ResponseEntity.ok(incidentRepository.save(incident));
    }

    @PutMapping("/incidents/{id}")
    public ResponseEntity<?> updateIncident(@PathVariable Long id, @RequestBody BreakdownIncident updated) {
        ResponseEntity<?> validationError = validateIncident(updated);
        if (validationError != null) return validationError;
        return incidentRepository.findById(id).map(existing -> {
            // ticketNumber immutable.
            if (!isBlank(updated.getFacility())) existing.setFacility(updated.getFacility());
            existing.setAssetName(updated.getAssetName());
            if (updated.getReportedTime() != null) existing.setReportedTime(updated.getReportedTime());
            existing.setSeverity(updated.getSeverity());
            existing.setSymptomDescription(updated.getSymptomDescription());
            existing.setDowntimeHours(updated.getDowntimeHours());
            if (updated.getRootCause() != null) existing.setRootCause(updated.getRootCause());
            if (updated.getCorrectiveAction() != null) existing.setCorrectiveAction(updated.getCorrectiveAction());
            if (!isBlank(updated.getStatus())) existing.setStatus(updated.getStatus());
            return ResponseEntity.ok(incidentRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/incidents/{id}")
    public ResponseEntity<Void> deleteIncident(@PathVariable Long id) {
        if (!incidentRepository.existsById(id)) return ResponseEntity.notFound().build();
        incidentRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Servicing Costs ---
    @GetMapping("/servicing-costs")
    public List<ServicingCostLog> getServicingCosts(@RequestParam(required = false) String facility) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(facility);
        List<ServicingCostLog> list = costLogRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(c -> plantScopeService.isPlantMatch(c.getFacility(), plantScope))
                    .toList();
        }
        return list;
    }

    private ResponseEntity<?> validateCostLog(ServicingCostLog log) {
        if (isBlank(log.getAssetName())) return badRequest("Asset Name is required for a servicing cost log.");
        if (isBlank(log.getServiceNature())) return badRequest("Service Nature is required.");
        if (!isBlank(log.getServiceDate()) && tryParseDateFlexible(log.getServiceDate()) == null) {
            return badRequest("Service Date must be a valid date (DD-MM-YYYY).");
        }
        Double[] costs = { log.getSparesCost(), log.getLaborCost(), log.getExternalVendorFee() };
        String[] labels = { "Spares Cost", "Labor Cost", "External Vendor Fee" };
        for (int i = 0; i < costs.length; i++) {
            if (costs[i] != null && (!Double.isFinite(costs[i]) || costs[i] < 0)) {
                return badRequest(labels[i] + " cannot be negative.");
            }
        }
        return null;
    }

    @PostMapping("/servicing-costs")
    public ResponseEntity<?> createServicingCost(@RequestBody ServicingCostLog costLog) {
        ResponseEntity<?> validationError = validateCostLog(costLog);
        if (validationError != null) return validationError;
        costLog.setId(null);
        if (costLog.getFacility() == null || costLog.getFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) costLog.setFacility(userPlant);
        }
        costLog.setLogNumber(nextServiceLogCode(costLog.getLogNumber()));
        return ResponseEntity.ok(costLogRepository.save(costLog));
    }

    @PutMapping("/servicing-costs/{id}")
    public ResponseEntity<?> updateServicingCost(@PathVariable Long id, @RequestBody ServicingCostLog updated) {
        ResponseEntity<?> validationError = validateCostLog(updated);
        if (validationError != null) return validationError;
        return costLogRepository.findById(id).map(existing -> {
            // logNumber immutable.
            existing.setAssetName(updated.getAssetName());
            if (!isBlank(updated.getFacility())) existing.setFacility(updated.getFacility());
            if (updated.getServiceDate() != null) existing.setServiceDate(updated.getServiceDate());
            existing.setServiceNature(updated.getServiceNature());
            if (updated.getSparesConsumed() != null) existing.setSparesConsumed(updated.getSparesConsumed());
            if (updated.getSparesCost() != null) existing.setSparesCost(updated.getSparesCost());
            if (updated.getLaborCost() != null) existing.setLaborCost(updated.getLaborCost());
            if (updated.getExternalVendorFee() != null) existing.setExternalVendorFee(updated.getExternalVendorFee());
            if (updated.getServicingVendor() != null) existing.setServicingVendor(updated.getServicingVendor());
            if (updated.getInvoiceRef() != null) existing.setInvoiceRef(updated.getInvoiceRef());
            if (updated.getWarrantyCovered() != null) existing.setWarrantyCovered(updated.getWarrantyCovered());
            return ResponseEntity.ok(costLogRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/servicing-costs/{id}")
    public ResponseEntity<Void> deleteServicingCost(@PathVariable Long id) {
        if (!costLogRepository.existsById(id)) return ResponseEntity.notFound().build();
        costLogRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
