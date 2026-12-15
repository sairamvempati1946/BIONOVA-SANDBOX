package com.bionova.controller;

import com.bionova.entity.harvesting.*;
import com.bionova.repository.harvesting.*;
import com.bionova.service.PlantScopeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/harvesting")
public class HarvestingController {

    @Autowired
    private HarvestBatchRepository harvestBatchRepository;

    @Autowired
    private PlantationParcelRepository parcelRepository;

    @Autowired
    private HarvestMachineryRepository machineryRepository;

    @Autowired
    private SilageBunkerRepository bunkerRepository;

    @Autowired
    private PlantScopeService plantScopeService;

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", message));
    }

    private ResponseEntity<Map<String, Object>> conflict(String message) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", message));
    }

    private ResponseEntity<Map<String, Object>> forbidden(String message) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", message));
    }

    private boolean isBlank(String val) {
        return val == null || val.trim().isEmpty();
    }

    private String resolveTargetPlant(String requestedPlant) {
        String restrictedPlant = plantScopeService.resolveUserPlantName();
        if (!isBlank(requestedPlant)) {
            PlantScopeService.Scope userScope = plantScopeService.resolveScope(null);
            if (plantScopeService.requiresFiltering(userScope)
                    && !plantScopeService.isPlantMatch(requestedPlant, userScope)) {
                return null; // Caller attempted cross-plant write outside their scope
            }
            return requestedPlant.trim();
        }
        return !isBlank(restrictedPlant) ? restrictedPlant.trim() : null;
    }

    private boolean isOutsideScope(String recordPlant) {
        if (isBlank(recordPlant)) {
            return false;
        }
        PlantScopeService.Scope userScope = plantScopeService.resolveScope(null);
        return plantScopeService.requiresFiltering(userScope)
                && !plantScopeService.isPlantMatch(recordPlant, userScope);
    }

    private String validateBatch(HarvestBatch batch) {
        if (isBlank(batch.getFarmName())) {
            return "Source plantation farm/parcel name is required.";
        }
        if (isBlank(batch.getCrop())) {
            return "Crop / feedstock variety is required.";
        }
        if (batch.getEstimatedYieldMT() == null || batch.getEstimatedYieldMT() <= 0) {
            return "Estimated yield (MT) must be greater than 0.";
        }
        if (batch.getActualHarvestedMT() != null && batch.getActualHarvestedMT() < 0) {
            return "Actual harvested yield (MT) cannot be negative.";
        }
        if (batch.getMoisturePercent() != null
                && (batch.getMoisturePercent() < 0 || batch.getMoisturePercent() > 100)) {
            return "Measured moisture percent must be between 0 and 100.";
        }
        return null;
    }

    private String validateParcel(PlantationParcel parcel) {
        if (isBlank(parcel.getName())) {
            return "Plantation block name is required.";
        }
        if (parcel.getAreaAcres() == null || parcel.getAreaAcres() <= 0) {
            return "Cultivated area (acres) must be greater than 0.";
        }
        if (isBlank(parcel.getVariety())) {
            return "Crop variety is required.";
        }
        if (parcel.getCuttingIntervalDays() != null && parcel.getCuttingIntervalDays() < 1) {
            return "Cutting interval days must be at least 1.";
        }
        if (parcel.getSoilHealthPH() != null
                && (parcel.getSoilHealthPH() < 0 || parcel.getSoilHealthPH() > 14)) {
            return "Soil pH must be between 0 and 14.";
        }
        return null;
    }

    private String validateFleet(HarvestMachinery unit) {
        if (isBlank(unit.getMachine())) {
            return "Machine name and model is required.";
        }
        if (isBlank(unit.getType())) {
            return "Machine type is required.";
        }
        if (isBlank(unit.getOperator())) {
            return "Assigned operator name is required.";
        }
        return null;
    }

    private String validateBunker(SilageBunker bunker) {
        if (isBlank(bunker.getName())) {
            return "Silage bunker name is required.";
        }
        if (isBlank(bunker.getFeedstockType())) {
            return "Feedstock crop / material is required.";
        }
        if (bunker.getCapacityMT() == null || bunker.getCapacityMT() <= 0) {
            return "Total bunker capacity (MT) must be greater than 0.";
        }
        double stock = bunker.getCurrentStockMT() != null ? bunker.getCurrentStockMT() : 0.0;
        if (stock < 0) {
            return "Current stock (MT) cannot be negative.";
        }
        if (stock > bunker.getCapacityMT()) {
            return "Current stock (MT) cannot exceed total bunker capacity (MT).";
        }
        if (bunker.getTemperatureC() != null
                && (bunker.getTemperatureC() < -20 || bunker.getTemperatureC() > 100)) {
            return "Core temperature must be between -20°C and 100°C.";
        }
        bunker.setCurrentStockMT(stock);
        bunker.setFillingPercent((int) Math.min(100, Math.round((stock / bunker.getCapacityMT()) * 100.0)));
        return null;
    }

    private static boolean isOperationalFleetStatus(String status) {
        if (status == null || status.trim().isEmpty()) return true;
        String lower = status.trim().toLowerCase();
        return !lower.contains("maint") && !lower.contains("down")
                && !lower.contains("repair") && !lower.contains("inactive");
    }

    // --- 0. Summary KPIs ---
    @GetMapping("/summary")
    public Map<String, Object> getSummary(@RequestParam(required = false) String plantLocation) {
        List<HarvestBatch> batches = getBatches(plantLocation);
        List<PlantationParcel> parcels = getParcels(plantLocation);
        List<HarvestMachinery> fleet = getFleet(plantLocation);
        List<SilageBunker> bunkers = getBunkers(plantLocation);

        double actualHarvestMT = batches.stream()
                .mapToDouble(b -> b.getActualHarvestedMT() != null ? b.getActualHarvestedMT() : 0.0)
                .sum();
        double estYieldMT = batches.stream()
                .mapToDouble(b -> b.getEstimatedYieldMT() != null ? b.getEstimatedYieldMT() : 0.0)
                .sum();
        long activeBatches = batches.stream()
                .filter(b -> b.getStatus() != null && (
                        b.getStatus().toLowerCase().contains("progress")
                                || b.getStatus().toLowerCase().contains("scheduled")))
                .count();
        List<Double> moistures = batches.stream()
                .map(HarvestBatch::getMoisturePercent)
                .filter(m -> m != null && m > 0)
                .toList();
        Double avgMoisture = moistures.isEmpty()
                ? null
                : Math.round((moistures.stream().mapToDouble(Double::doubleValue).sum() / moistures.size()) * 10.0) / 10.0;

        double totalAcreage = parcels.stream()
                .mapToDouble(p -> p.getAreaAcres() != null ? p.getAreaAcres() : 0.0)
                .sum();
        long operationalFleet = fleet.stream()
                .filter(m -> isOperationalFleetStatus(m.getMaintenanceStatus()))
                .count();
        double totalBunkerStock = bunkers.stream()
                .mapToDouble(b -> b.getCurrentStockMT() != null ? b.getCurrentStockMT() : 0.0)
                .sum();
        double totalBunkerCap = bunkers.stream()
                .mapToDouble(b -> b.getCapacityMT() != null ? b.getCapacityMT() : 0.0)
                .sum();
        int bunkerPct = totalBunkerCap > 0 ? (int) Math.min(100, Math.round((totalBunkerStock / totalBunkerCap) * 100.0)) : 0;

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalBatches", batches.size());
        summary.put("activeBatches", activeBatches);
        summary.put("actualHarvestedMT", Math.round(actualHarvestMT * 10.0) / 10.0);
        summary.put("estimatedYieldMT", Math.round(estYieldMT * 10.0) / 10.0);
        summary.put("dailyHarvestMT", Math.round((actualHarvestMT > 0 ? actualHarvestMT : estYieldMT) * 10.0) / 10.0);
        summary.put("avgMoisturePct", avgMoisture);
        summary.put("moistureLogCount", moistures.size());
        summary.put("totalParcels", parcels.size());
        summary.put("totalAcreage", Math.round(totalAcreage * 10.0) / 10.0);
        summary.put("totalFleet", fleet.size());
        summary.put("operationalFleet", operationalFleet);
        summary.put("totalBunkers", bunkers.size());
        summary.put("totalBunkerStockMT", Math.round(totalBunkerStock * 10.0) / 10.0);
        summary.put("totalBunkerCapacityMT", Math.round(totalBunkerCap * 10.0) / 10.0);
        summary.put("bunkerUtilizationPct", bunkerPct);
        return summary;
    }

    // --- 1. Harvest Batches / Cycles ---
    @GetMapping("/batches")
    public List<HarvestBatch> getBatches(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<HarvestBatch> list = harvestBatchRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(b -> plantScopeService.isPlantMatch(b.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @GetMapping("/batches/{id}")
    public ResponseEntity<?> getBatchById(@PathVariable String id) {
        return harvestBatchRepository.findById(id).<ResponseEntity<?>>map(batch -> {
            if (isOutsideScope(batch.getPlantLocation())) {
                return forbidden("Harvest batch is outside your authorized plant scope.");
            }
            return ResponseEntity.ok(batch);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/batches")
    public ResponseEntity<?> createBatch(@RequestBody HarvestBatch batch) {
        if (isBlank(batch.getId())) {
            batch.setId("HARV-2026-" + (System.currentTimeMillis() % 10000));
        } else {
            batch.setId(batch.getId().trim());
            if (harvestBatchRepository.existsById(batch.getId())) {
                return conflict("Harvest batch ID '" + batch.getId() + "' already exists.");
            }
        }
        if (!isBlank(batch.getPlantLocation())) {
            String resolved = resolveTargetPlant(batch.getPlantLocation());
            if (resolved == null) {
                return forbidden("Selected plant location is outside your authorized scope.");
            }
            batch.setPlantLocation(resolved);
        } else {
            batch.setPlantLocation(resolveTargetPlant(null));
        }
        String err = validateBatch(batch);
        if (err != null) return badRequest(err);
        if (isBlank(batch.getStatus())) batch.setStatus("Scheduled");
        return ResponseEntity.status(HttpStatus.CREATED).body(harvestBatchRepository.save(batch));
    }

    @PutMapping("/batches/{id}")
    public ResponseEntity<?> updateBatch(@PathVariable String id, @RequestBody HarvestBatch updated) {
        String err = validateBatch(updated);
        if (err != null) return badRequest(err);

        var existingOpt = harvestBatchRepository.findById(id);
        if (existingOpt.isPresent()) {
            HarvestBatch existing = existingOpt.get();
            if (isOutsideScope(existing.getPlantLocation())) {
                return forbidden("Harvest batch is outside your authorized plant scope.");
            }
            existing.setParcelId(updated.getParcelId());
            existing.setFarmName(updated.getFarmName());
            existing.setCrop(updated.getCrop());
            existing.setAcreage(updated.getAcreage());
            existing.setCutNumber(updated.getCutNumber());
            existing.setPlannedHarvestDate(updated.getPlannedHarvestDate());
            existing.setEstimatedYieldMT(updated.getEstimatedYieldMT());
            existing.setActualHarvestedMT(updated.getActualHarvestedMT());
            existing.setMoisturePercent(updated.getMoisturePercent());
            existing.setTargetMoisture(updated.getTargetMoisture());
            existing.setAssignedFleet(updated.getAssignedFleet());
            existing.setSilageBunker(updated.getSilageBunker());
            existing.setStatus(isBlank(updated.getStatus()) ? existing.getStatus() : updated.getStatus());
            existing.setSupervisor(updated.getSupervisor());
            existing.setNotes(updated.getNotes());
            if (!isBlank(updated.getPlantLocation())) {
                String resolved = resolveTargetPlant(updated.getPlantLocation());
                if (resolved == null) {
                    return forbidden("Selected plant location is outside your authorized scope.");
                }
                existing.setPlantLocation(resolved);
            } else if (isBlank(existing.getPlantLocation())) {
                existing.setPlantLocation(resolveTargetPlant(null));
            }
            return ResponseEntity.ok(harvestBatchRepository.save(existing));
        } else {
            updated.setId(id);
            if (!isBlank(updated.getPlantLocation())) {
                String resolved = resolveTargetPlant(updated.getPlantLocation());
                if (resolved == null) {
                    return forbidden("Selected plant location is outside your authorized scope.");
                }
                updated.setPlantLocation(resolved);
            } else {
                updated.setPlantLocation(resolveTargetPlant(null));
            }
            if (isBlank(updated.getStatus())) updated.setStatus("Scheduled");
            return ResponseEntity.ok(harvestBatchRepository.save(updated));
        }
    }

    @DeleteMapping("/batches/{id}")
    public ResponseEntity<?> deleteBatch(@PathVariable String id) {
        var existingOpt = harvestBatchRepository.findById(id);
        if (existingOpt.isEmpty()) return ResponseEntity.notFound().build();
        if (isOutsideScope(existingOpt.get().getPlantLocation())) {
            return forbidden("Harvest batch is outside your authorized plant scope.");
        }
        harvestBatchRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 2. Contracted Plantation Blocks ---
    @GetMapping("/parcels")
    public List<PlantationParcel> getParcels(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<PlantationParcel> list = parcelRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(p -> plantScopeService.isPlantMatch(p.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @GetMapping("/parcels/{id}")
    public ResponseEntity<?> getParcelById(@PathVariable String id) {
        return parcelRepository.findById(id).<ResponseEntity<?>>map(parcel -> {
            if (isOutsideScope(parcel.getPlantLocation())) {
                return forbidden("Plantation block is outside your authorized plant scope.");
            }
            return ResponseEntity.ok(parcel);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/parcels")
    public ResponseEntity<?> createParcel(@RequestBody PlantationParcel parcel) {
        if (isBlank(parcel.getId())) {
            parcel.setId("PARCEL-" + (System.currentTimeMillis() % 10000));
        } else {
            parcel.setId(parcel.getId().trim());
            if (parcelRepository.existsById(parcel.getId())) {
                return conflict("Plantation block ID '" + parcel.getId() + "' already exists.");
            }
        }
        if (!isBlank(parcel.getPlantLocation())) {
            String resolved = resolveTargetPlant(parcel.getPlantLocation());
            if (resolved == null) {
                return forbidden("Selected plant location is outside your authorized scope.");
            }
            parcel.setPlantLocation(resolved);
        } else {
            parcel.setPlantLocation(resolveTargetPlant(null));
        }
        String err = validateParcel(parcel);
        if (err != null) return badRequest(err);
        return ResponseEntity.status(HttpStatus.CREATED).body(parcelRepository.save(parcel));
    }

    @PutMapping("/parcels/{id}")
    public ResponseEntity<?> updateParcel(@PathVariable String id, @RequestBody PlantationParcel updated) {
        String err = validateParcel(updated);
        if (err != null) return badRequest(err);

        var existingOpt = parcelRepository.findById(id);
        if (existingOpt.isPresent()) {
            PlantationParcel existing = existingOpt.get();
            if (isOutsideScope(existing.getPlantLocation())) {
                return forbidden("Plantation block is outside your authorized plant scope.");
            }
            existing.setName(updated.getName());
            existing.setAreaAcres(updated.getAreaAcres());
            existing.setVariety(updated.getVariety());
            existing.setSowingDate(updated.getSowingDate());
            existing.setCuttingIntervalDays(updated.getCuttingIntervalDays());
            existing.setAnnualYieldMT(updated.getAnnualYieldMT());
            existing.setFertigationSource(updated.getFertigationSource());
            existing.setSoilHealthPH(updated.getSoilHealthPH());
            existing.setFarmerContract(updated.getFarmerContract());
            if (!isBlank(updated.getPlantLocation())) {
                String resolved = resolveTargetPlant(updated.getPlantLocation());
                if (resolved == null) {
                    return forbidden("Selected plant location is outside your authorized scope.");
                }
                existing.setPlantLocation(resolved);
            } else if (isBlank(existing.getPlantLocation())) {
                existing.setPlantLocation(resolveTargetPlant(null));
            }
            return ResponseEntity.ok(parcelRepository.save(existing));
        } else {
            updated.setId(id);
            if (!isBlank(updated.getPlantLocation())) {
                String resolved = resolveTargetPlant(updated.getPlantLocation());
                if (resolved == null) {
                    return forbidden("Selected plant location is outside your authorized scope.");
                }
                updated.setPlantLocation(resolved);
            } else {
                updated.setPlantLocation(resolveTargetPlant(null));
            }
            return ResponseEntity.ok(parcelRepository.save(updated));
        }
    }

    @DeleteMapping("/parcels/{id}")
    public ResponseEntity<?> deleteParcel(@PathVariable String id) {
        var existingOpt = parcelRepository.findById(id);
        if (existingOpt.isEmpty()) return ResponseEntity.notFound().build();
        if (isOutsideScope(existingOpt.get().getPlantLocation())) {
            return forbidden("Plantation block is outside your authorized plant scope.");
        }
        parcelRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 3. Forage Harvesters & Machinery Fleet ---
    @GetMapping("/fleet")
    public List<HarvestMachinery> getFleet(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<HarvestMachinery> list = machineryRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(m -> plantScopeService.isPlantMatch(m.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @GetMapping("/fleet/{id}")
    public ResponseEntity<?> getFleetById(@PathVariable String id) {
        return machineryRepository.findById(id).<ResponseEntity<?>>map(unit -> {
            if (isOutsideScope(unit.getPlantLocation())) {
                return forbidden("Machinery unit is outside your authorized plant scope.");
            }
            return ResponseEntity.ok(unit);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/fleet")
    public ResponseEntity<?> createMachinery(@RequestBody HarvestMachinery unit) {
        if (isBlank(unit.getId())) {
            unit.setId("EQ-FLT-" + (System.currentTimeMillis() % 10000));
        } else {
            unit.setId(unit.getId().trim());
            if (machineryRepository.existsById(unit.getId())) {
                return conflict("Machinery unit ID '" + unit.getId() + "' already exists.");
            }
        }
        if (!isBlank(unit.getPlantLocation())) {
            String resolved = resolveTargetPlant(unit.getPlantLocation());
            if (resolved == null) {
                return forbidden("Selected plant location is outside your authorized scope.");
            }
            unit.setPlantLocation(resolved);
        } else {
            unit.setPlantLocation(resolveTargetPlant(null));
        }
        String err = validateFleet(unit);
        if (err != null) return badRequest(err);
        if (isBlank(unit.getMaintenanceStatus())) unit.setMaintenanceStatus("Operating Normal");
        return ResponseEntity.status(HttpStatus.CREATED).body(machineryRepository.save(unit));
    }

    @PutMapping("/fleet/{id}")
    public ResponseEntity<?> updateMachinery(@PathVariable String id, @RequestBody HarvestMachinery updated) {
        String err = validateFleet(updated);
        if (err != null) return badRequest(err);

        var existingOpt = machineryRepository.findById(id);
        if (existingOpt.isPresent()) {
            HarvestMachinery existing = existingOpt.get();
            if (isOutsideScope(existing.getPlantLocation())) {
                return forbidden("Machinery unit is outside your authorized plant scope.");
            }
            existing.setMachine(updated.getMachine());
            existing.setType(updated.getType());
            existing.setCapacity(updated.getCapacity());
            existing.setCuttingLength(updated.getCuttingLength());
            existing.setFuelConsumption(updated.getFuelConsumption());
            existing.setActiveLocation(updated.getActiveLocation());
            existing.setOperator(updated.getOperator());
            existing.setMaintenanceStatus(
                    isBlank(updated.getMaintenanceStatus())
                            ? existing.getMaintenanceStatus()
                            : updated.getMaintenanceStatus());
            if (!isBlank(updated.getPlantLocation())) {
                String resolved = resolveTargetPlant(updated.getPlantLocation());
                if (resolved == null) {
                    return forbidden("Selected plant location is outside your authorized scope.");
                }
                existing.setPlantLocation(resolved);
            } else if (isBlank(existing.getPlantLocation())) {
                existing.setPlantLocation(resolveTargetPlant(null));
            }
            return ResponseEntity.ok(machineryRepository.save(existing));
        } else {
            updated.setId(id);
            if (!isBlank(updated.getPlantLocation())) {
                String resolved = resolveTargetPlant(updated.getPlantLocation());
                if (resolved == null) {
                    return forbidden("Selected plant location is outside your authorized scope.");
                }
                updated.setPlantLocation(resolved);
            } else {
                updated.setPlantLocation(resolveTargetPlant(null));
            }
            if (isBlank(updated.getMaintenanceStatus())) updated.setMaintenanceStatus("Operating Normal");
            return ResponseEntity.ok(machineryRepository.save(updated));
        }
    }

    @DeleteMapping("/fleet/{id}")
    public ResponseEntity<?> deleteMachinery(@PathVariable String id) {
        var existingOpt = machineryRepository.findById(id);
        if (existingOpt.isEmpty()) return ResponseEntity.notFound().build();
        if (isOutsideScope(existingOpt.get().getPlantLocation())) {
            return forbidden("Machinery unit is outside your authorized plant scope.");
        }
        machineryRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 4. Silage Bunkers & Ensiling Reserve ---
    @GetMapping("/bunkers")
    public List<SilageBunker> getBunkers(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<SilageBunker> list = bunkerRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(b -> plantScopeService.isPlantMatch(b.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @GetMapping("/bunkers/{id}")
    public ResponseEntity<?> getBunkerById(@PathVariable String id) {
        return bunkerRepository.findById(id).<ResponseEntity<?>>map(bunker -> {
            if (isOutsideScope(bunker.getPlantLocation())) {
                return forbidden("Silage bunker is outside your authorized plant scope.");
            }
            return ResponseEntity.ok(bunker);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping("/bunkers")
    public ResponseEntity<?> createBunker(@RequestBody SilageBunker bunker) {
        if (isBlank(bunker.getId())) {
            bunker.setId("BNK-" + (System.currentTimeMillis() % 10000));
        } else {
            bunker.setId(bunker.getId().trim());
            if (bunkerRepository.existsById(bunker.getId())) {
                return conflict("Silage bunker ID '" + bunker.getId() + "' already exists.");
            }
        }
        if (!isBlank(bunker.getPlantLocation())) {
            String resolved = resolveTargetPlant(bunker.getPlantLocation());
            if (resolved == null) {
                return forbidden("Selected plant location is outside your authorized scope.");
            }
            bunker.setPlantLocation(resolved);
        } else {
            bunker.setPlantLocation(resolveTargetPlant(null));
        }
        String err = validateBunker(bunker);
        if (err != null) return badRequest(err);
        return ResponseEntity.status(HttpStatus.CREATED).body(bunkerRepository.save(bunker));
    }

    @PutMapping("/bunkers/{id}")
    public ResponseEntity<?> updateBunker(@PathVariable String id, @RequestBody SilageBunker updated) {
        String err = validateBunker(updated);
        if (err != null) return badRequest(err);

        var existingOpt = bunkerRepository.findById(id);
        if (existingOpt.isPresent()) {
            SilageBunker existing = existingOpt.get();
            if (isOutsideScope(existing.getPlantLocation())) {
                return forbidden("Silage bunker is outside your authorized plant scope.");
            }
            existing.setName(updated.getName());
            existing.setCapacityMT(updated.getCapacityMT());
            existing.setCurrentStockMT(updated.getCurrentStockMT());
            existing.setFillingPercent(updated.getFillingPercent());
            existing.setEnsilingType(updated.getEnsilingType());
            existing.setTemperatureC(updated.getTemperatureC());
            existing.setRetentionDays(updated.getRetentionDays());
            existing.setFeedstockType(updated.getFeedstockType());
            if (!isBlank(updated.getPlantLocation())) {
                String resolved = resolveTargetPlant(updated.getPlantLocation());
                if (resolved == null) {
                    return forbidden("Selected plant location is outside your authorized scope.");
                }
                existing.setPlantLocation(resolved);
            } else if (isBlank(existing.getPlantLocation())) {
                existing.setPlantLocation(resolveTargetPlant(null));
            }
            return ResponseEntity.ok(bunkerRepository.save(existing));
        } else {
            updated.setId(id);
            if (!isBlank(updated.getPlantLocation())) {
                String resolved = resolveTargetPlant(updated.getPlantLocation());
                if (resolved == null) {
                    return forbidden("Selected plant location is outside your authorized scope.");
                }
                updated.setPlantLocation(resolved);
            } else {
                updated.setPlantLocation(resolveTargetPlant(null));
            }
            return ResponseEntity.ok(bunkerRepository.save(updated));
        }
    }

    @DeleteMapping("/bunkers/{id}")
    public ResponseEntity<?> deleteBunker(@PathVariable String id) {
        var existingOpt = bunkerRepository.findById(id);
        if (existingOpt.isEmpty()) return ResponseEntity.notFound().build();
        SilageBunker target = existingOpt.get();
        if (isOutsideScope(target.getPlantLocation())) {
            return forbidden("Silage bunker is outside your authorized plant scope.");
        }

        // Clear references to this deleted bunker on linked harvest batches
        String targetName = target.getName() != null ? target.getName().trim() : "";
        String targetId = target.getId() != null ? target.getId().trim() : id;
        List<HarvestBatch> linkedBatches = harvestBatchRepository.findAll().stream()
                .filter(b -> {
                    String bnk = b.getSilageBunker() != null ? b.getSilageBunker().trim() : "";
                    if (bnk.isEmpty()) return false;
                    return bnk.equalsIgnoreCase(targetId)
                            || (!targetName.isEmpty() && (bnk.equalsIgnoreCase(targetName)
                                    || bnk.toLowerCase().startsWith((targetName + " (").toLowerCase())));
                })
                .toList();
        if (!linkedBatches.isEmpty()) {
            harvestBatchRepository.deleteAll(linkedBatches);
        }

        bunkerRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
