package com.bionova.controller;

import com.bionova.entity.harvesting.*;
import com.bionova.repository.harvesting.*;
import com.bionova.service.PlantScopeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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

    @PostMapping("/batches")
    public ResponseEntity<HarvestBatch> createBatch(@RequestBody HarvestBatch batch) {
        if (batch.getId() == null || batch.getId().trim().isEmpty()) {
            batch.setId("HARV-2026-" + (System.currentTimeMillis() % 10000));
        }
        if (batch.getPlantLocation() == null || batch.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) batch.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(harvestBatchRepository.save(batch));
    }

    @PutMapping("/batches/{id}")
    public ResponseEntity<HarvestBatch> updateBatch(@PathVariable String id, @RequestBody HarvestBatch updated) {
        return harvestBatchRepository.findById(id).map(existing -> {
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
            existing.setStatus(updated.getStatus());
            existing.setSupervisor(updated.getSupervisor());
            existing.setNotes(updated.getNotes());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            return ResponseEntity.ok(harvestBatchRepository.save(existing));
        }).orElseGet(() -> {
            updated.setId(id);
            if (updated.getPlantLocation() == null || updated.getPlantLocation().isBlank()) {
                String userPlant = plantScopeService.resolveUserPlantName();
                if (userPlant != null) updated.setPlantLocation(userPlant);
            }
            return ResponseEntity.ok(harvestBatchRepository.save(updated));
        });
    }

    @DeleteMapping("/batches/{id}")
    public ResponseEntity<Void> deleteBatch(@PathVariable String id) {
        if (!harvestBatchRepository.existsById(id)) return ResponseEntity.notFound().build();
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

    @PostMapping("/parcels")
    public ResponseEntity<PlantationParcel> createParcel(@RequestBody PlantationParcel parcel) {
        if (parcel.getId() == null || parcel.getId().trim().isEmpty()) {
            parcel.setId("PARCEL-" + (System.currentTimeMillis() % 10000));
        }
        if (parcel.getPlantLocation() == null || parcel.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) parcel.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(parcelRepository.save(parcel));
    }

    @PutMapping("/parcels/{id}")
    public ResponseEntity<PlantationParcel> updateParcel(@PathVariable String id, @RequestBody PlantationParcel updated) {
        return parcelRepository.findById(id).map(existing -> {
            existing.setName(updated.getName());
            existing.setAreaAcres(updated.getAreaAcres());
            existing.setVariety(updated.getVariety());
            existing.setSowingDate(updated.getSowingDate());
            existing.setCuttingIntervalDays(updated.getCuttingIntervalDays());
            existing.setAnnualYieldMT(updated.getAnnualYieldMT());
            existing.setFertigationSource(updated.getFertigationSource());
            existing.setSoilHealthPH(updated.getSoilHealthPH());
            existing.setFarmerContract(updated.getFarmerContract());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            return ResponseEntity.ok(parcelRepository.save(existing));
        }).orElseGet(() -> {
            updated.setId(id);
            if (updated.getPlantLocation() == null || updated.getPlantLocation().isBlank()) {
                String userPlant = plantScopeService.resolveUserPlantName();
                if (userPlant != null) updated.setPlantLocation(userPlant);
            }
            return ResponseEntity.ok(parcelRepository.save(updated));
        });
    }

    @DeleteMapping("/parcels/{id}")
    public ResponseEntity<Void> deleteParcel(@PathVariable String id) {
        if (!parcelRepository.existsById(id)) return ResponseEntity.notFound().build();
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

    @PostMapping("/fleet")
    public ResponseEntity<HarvestMachinery> createMachinery(@RequestBody HarvestMachinery unit) {
        if (unit.getId() == null || unit.getId().trim().isEmpty()) {
            unit.setId("EQ-FLT-" + (System.currentTimeMillis() % 10000));
        }
        if (unit.getPlantLocation() == null || unit.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) unit.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(machineryRepository.save(unit));
    }

    @PutMapping("/fleet/{id}")
    public ResponseEntity<HarvestMachinery> updateMachinery(@PathVariable String id, @RequestBody HarvestMachinery updated) {
        return machineryRepository.findById(id).map(existing -> {
            existing.setMachine(updated.getMachine());
            existing.setType(updated.getType());
            existing.setCapacity(updated.getCapacity());
            existing.setCuttingLength(updated.getCuttingLength());
            existing.setFuelConsumption(updated.getFuelConsumption());
            existing.setActiveLocation(updated.getActiveLocation());
            existing.setOperator(updated.getOperator());
            existing.setMaintenanceStatus(updated.getMaintenanceStatus());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            return ResponseEntity.ok(machineryRepository.save(existing));
        }).orElseGet(() -> {
            updated.setId(id);
            if (updated.getPlantLocation() == null || updated.getPlantLocation().isBlank()) {
                String userPlant = plantScopeService.resolveUserPlantName();
                if (userPlant != null) updated.setPlantLocation(userPlant);
            }
            return ResponseEntity.ok(machineryRepository.save(updated));
        });
    }

    @DeleteMapping("/fleet/{id}")
    public ResponseEntity<Void> deleteMachinery(@PathVariable String id) {
        if (!machineryRepository.existsById(id)) return ResponseEntity.notFound().build();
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

    @PostMapping("/bunkers")
    public ResponseEntity<SilageBunker> createBunker(@RequestBody SilageBunker bunker) {
        if (bunker.getId() == null || bunker.getId().trim().isEmpty()) {
            bunker.setId("BNK-" + (System.currentTimeMillis() % 10000));
        }
        if (bunker.getPlantLocation() == null || bunker.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) bunker.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(bunkerRepository.save(bunker));
    }

    @PutMapping("/bunkers/{id}")
    public ResponseEntity<SilageBunker> updateBunker(@PathVariable String id, @RequestBody SilageBunker updated) {
        return bunkerRepository.findById(id).map(existing -> {
            existing.setName(updated.getName());
            existing.setCapacityMT(updated.getCapacityMT());
            existing.setCurrentStockMT(updated.getCurrentStockMT());
            existing.setFillingPercent(updated.getFillingPercent());
            existing.setEnsilingType(updated.getEnsilingType());
            existing.setTemperatureC(updated.getTemperatureC());
            existing.setRetentionDays(updated.getRetentionDays());
            existing.setFeedstockType(updated.getFeedstockType());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            return ResponseEntity.ok(bunkerRepository.save(existing));
        }).orElseGet(() -> {
            updated.setId(id);
            if (updated.getPlantLocation() == null || updated.getPlantLocation().isBlank()) {
                String userPlant = plantScopeService.resolveUserPlantName();
                if (userPlant != null) updated.setPlantLocation(userPlant);
            }
            return ResponseEntity.ok(bunkerRepository.save(updated));
        });
    }

    @DeleteMapping("/bunkers/{id}")
    public ResponseEntity<Void> deleteBunker(@PathVariable String id) {
        if (!bunkerRepository.existsById(id)) return ResponseEntity.notFound().build();
        bunkerRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
