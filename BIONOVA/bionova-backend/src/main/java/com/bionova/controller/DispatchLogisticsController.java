package com.bionova.controller;

import com.bionova.entity.dispatchlogistics.*;
import com.bionova.repository.dispatchlogistics.*;
import com.bionova.service.PlantScopeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dispatch-logistics")
public class DispatchLogisticsController {

    @Autowired
    private VehicleTripSheetRepository tripSheetRepository;

    @Autowired
    private FleetDriverRepository driverRepository;

    @Autowired
    private LogisticsWeighbridgeSlipRepository weighbridgeSlipRepository;

    @Autowired
    private TransitTemperatureLogRepository temperatureLogRepository;

    @Autowired
    private RouteCorridorRepository routeCorridorRepository;

    @Autowired
    private PlantScopeService plantScopeService;

    // --- Trip Sheets ---
    @GetMapping("/trip-sheets")
    public List<VehicleTripSheet> getTripSheets(@RequestParam(required = false) String plantLocation) {
        String targetPlant = plantScopeService.getEffectivePlant(plantLocation);
        List<VehicleTripSheet> list = tripSheetRepository.findAll();
        if (targetPlant != null && !targetPlant.isBlank()) {
            return list.stream()
                    .filter(t -> plantScopeService.isPlantMatch(t.getPlantLocation(), targetPlant)
                            || (t.getDestination() != null && plantScopeService.isPlantMatch(t.getDestination(), targetPlant))
                            || (t.getOrigin() != null && plantScopeService.isPlantMatch(t.getOrigin(), targetPlant)))
                    .toList();
        }
        return list;
    }

    @PostMapping("/trip-sheets")
    public ResponseEntity<VehicleTripSheet> createTripSheet(@RequestBody VehicleTripSheet tripSheet) {
        tripSheet.setId(null);
        if (tripSheet.getPlantLocation() == null || tripSheet.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) tripSheet.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(tripSheetRepository.save(tripSheet));
    }

    @PutMapping("/trip-sheets/{id}")
    public ResponseEntity<VehicleTripSheet> updateTripSheet(@PathVariable Long id, @RequestBody VehicleTripSheet updated) {
        return tripSheetRepository.findById(id).map(existing -> {
            existing.setTripNumber(updated.getTripNumber());
            existing.setOrigin(updated.getOrigin());
            existing.setDestination(updated.getDestination());
            existing.setAssignedVehicle(updated.getAssignedVehicle());
            existing.setAssignedDriver(updated.getAssignedDriver());
            existing.setCargoCategory(updated.getCargoCategory());
            existing.setDispatchQtyMT(updated.getDispatchQtyMT());
            existing.setDispatchDateTime(updated.getDispatchDateTime());
            existing.setStatus(updated.getStatus());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            return ResponseEntity.ok(tripSheetRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/trip-sheets/{id}")
    public ResponseEntity<Void> deleteTripSheet(@PathVariable Long id) {
        if (!tripSheetRepository.existsById(id)) return ResponseEntity.notFound().build();
        tripSheetRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Drivers ---
    @GetMapping("/drivers")
    public List<FleetDriver> getDrivers(@RequestParam(required = false) String plantLocation) {
        String targetPlant = plantScopeService.getEffectivePlant(plantLocation);
        List<FleetDriver> list = driverRepository.findAll();
        if (targetPlant != null && !targetPlant.isBlank()) {
            return list.stream()
                    .filter(d -> plantScopeService.isPlantMatch(d.getPlantLocation(), targetPlant))
                    .toList();
        }
        return list;
    }

    @PostMapping("/drivers")
    public ResponseEntity<FleetDriver> createDriver(@RequestBody FleetDriver driver) {
        driver.setId(null);
        if (driver.getPlantLocation() == null || driver.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) driver.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(driverRepository.save(driver));
    }

    @PutMapping("/drivers/{id}")
    public ResponseEntity<FleetDriver> updateDriver(@PathVariable Long id, @RequestBody FleetDriver updated) {
        return driverRepository.findById(id).map(existing -> {
            existing.setName(updated.getName());
            existing.setPhone(updated.getPhone());
            existing.setLicenseNumber(updated.getLicenseNumber());
            existing.setLicenseExpiry(updated.getLicenseExpiry());
            existing.setHazmatCertified(updated.getHazmatCertified());
            existing.setAssignedVehicle(updated.getAssignedVehicle());
            existing.setDutyStatus(updated.getDutyStatus());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            return ResponseEntity.ok(driverRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/drivers/{id}")
    public ResponseEntity<Void> deleteDriver(@PathVariable Long id) {
        if (!driverRepository.existsById(id)) return ResponseEntity.notFound().build();
        driverRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Weighbridge Slips ---
    @GetMapping("/weighbridge-slips")
    public List<LogisticsWeighbridgeSlip> getWeighbridgeSlips(@RequestParam(required = false) String plantLocation) {
        String targetPlant = plantScopeService.getEffectivePlant(plantLocation);
        List<LogisticsWeighbridgeSlip> list = weighbridgeSlipRepository.findAll();
        if (targetPlant != null && !targetPlant.isBlank()) {
            return list.stream()
                    .filter(w -> plantScopeService.isPlantMatch(w.getPlantLocation(), targetPlant))
                    .toList();
        }
        return list;
    }

    @PostMapping("/weighbridge-slips")
    public ResponseEntity<LogisticsWeighbridgeSlip> createWeighbridgeSlip(@RequestBody LogisticsWeighbridgeSlip slip) {
        slip.setId(null);
        if (slip.getPlantLocation() == null || slip.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) slip.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(weighbridgeSlipRepository.save(slip));
    }

    @PutMapping("/weighbridge-slips/{id}")
    public ResponseEntity<LogisticsWeighbridgeSlip> updateWeighbridgeSlip(@PathVariable Long id, @RequestBody LogisticsWeighbridgeSlip updated) {
        return weighbridgeSlipRepository.findById(id).map(existing -> {
            existing.setSlipNumber(updated.getSlipNumber());
            existing.setTripNumber(updated.getTripNumber());
            existing.setVehicleNo(updated.getVehicleNo());
            existing.setInboundGrossMT(updated.getInboundGrossMT());
            existing.setOutboundTareMT(updated.getOutboundTareMT());
            existing.setNetWeightMT(updated.getNetWeightMT());
            existing.setExpectedQtyMT(updated.getExpectedQtyMT());
            existing.setOperatorName(updated.getOperatorName());
            existing.setScaleTimestamp(updated.getScaleTimestamp());
            existing.setStatus(updated.getStatus());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            return ResponseEntity.ok(weighbridgeSlipRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/weighbridge-slips/{id}")
    public ResponseEntity<Void> deleteWeighbridgeSlip(@PathVariable Long id) {
        if (!weighbridgeSlipRepository.existsById(id)) return ResponseEntity.notFound().build();
        weighbridgeSlipRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Temperature Logs ---
    @GetMapping("/temperature-logs")
    public List<TransitTemperatureLog> getTemperatureLogs(@RequestParam(required = false) String plantLocation) {
        String targetPlant = plantScopeService.getEffectivePlant(plantLocation);
        List<TransitTemperatureLog> list = temperatureLogRepository.findAll();
        if (targetPlant != null && !targetPlant.isBlank()) {
            return list.stream()
                    .filter(l -> plantScopeService.isPlantMatch(l.getPlantLocation(), targetPlant))
                    .toList();
        }
        return list;
    }

    @PostMapping("/temperature-logs")
    public ResponseEntity<TransitTemperatureLog> createTemperatureLog(@RequestBody TransitTemperatureLog log) {
        log.setId(null);
        if (log.getPlantLocation() == null || log.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) log.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(temperatureLogRepository.save(log));
    }

    @PutMapping("/temperature-logs/{id}")
    public ResponseEntity<TransitTemperatureLog> updateTemperatureLog(@PathVariable Long id, @RequestBody TransitTemperatureLog updated) {
        return temperatureLogRepository.findById(id).map(existing -> {
            existing.setSensorTag(updated.getSensorTag());
            existing.setTripNumber(updated.getTripNumber());
            existing.setCargoType(updated.getCargoType());
            existing.setCurrentTempC(updated.getCurrentTempC());
            existing.setMinThresholdC(updated.getMinThresholdC());
            existing.setMaxThresholdC(updated.getMaxThresholdC());
            existing.setAmbientTempC(updated.getAmbientTempC());
            existing.setLogTimestamp(updated.getLogTimestamp());
            existing.setStatus(updated.getStatus());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            return ResponseEntity.ok(temperatureLogRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/temperature-logs/{id}")
    public ResponseEntity<Void> deleteTemperatureLog(@PathVariable Long id) {
        if (!temperatureLogRepository.existsById(id)) return ResponseEntity.notFound().build();
        temperatureLogRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Route Tracking & Transit Telemetry ---
    @GetMapping("/routes")
    public List<RouteCorridor> getRoutes(@RequestParam(required = false) String plantLocation) {
        String targetPlant = plantScopeService.getEffectivePlant(plantLocation);
        List<RouteCorridor> list = routeCorridorRepository.findAll();
        if (targetPlant != null && !targetPlant.isBlank()) {
            return list.stream()
                    .filter(r -> plantScopeService.isPlantMatch(r.getPlantLocation(), targetPlant)
                            || (r.getDestination() != null && plantScopeService.isPlantMatch(r.getDestination(), targetPlant))
                            || (r.getOrigin() != null && plantScopeService.isPlantMatch(r.getOrigin(), targetPlant)))
                    .toList();
        }
        return list;
    }

    @PostMapping("/routes")
    public ResponseEntity<RouteCorridor> createRoute(@RequestBody RouteCorridor route) {
        route.setId(null);
        if (route.getPlantLocation() == null || route.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) route.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(routeCorridorRepository.save(route));
    }

    @PutMapping("/routes/{id}")
    public ResponseEntity<RouteCorridor> updateRoute(@PathVariable Long id, @RequestBody RouteCorridor updated) {
        return routeCorridorRepository.findById(id).map(existing -> {
            existing.setCorridorName(updated.getCorridorName());
            existing.setCorridorCategory(updated.getCorridorCategory());
            existing.setBadgeColor(updated.getBadgeColor());
            existing.setOrigin(updated.getOrigin());
            existing.setDestination(updated.getDestination());
            existing.setDistanceKm(updated.getDistanceKm());
            existing.setEstTransitTime(updated.getEstTransitTime());
            existing.setHighwayRoute(updated.getHighwayRoute());
            existing.setAssignedVehicle(updated.getAssignedVehicle());
            existing.setDriverName(updated.getDriverName());
            existing.setSpeedKmh(updated.getSpeedKmh());
            existing.setEtaRemaining(updated.getEtaRemaining());
            existing.setTransitProgressPercent(updated.getTransitProgressPercent());
            existing.setStatus(updated.getStatus());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            return ResponseEntity.ok(routeCorridorRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/routes/{id}")
    public ResponseEntity<Void> deleteRoute(@PathVariable Long id) {
        if (!routeCorridorRepository.existsById(id)) return ResponseEntity.notFound().build();
        routeCorridorRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
