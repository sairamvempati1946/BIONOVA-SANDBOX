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

    @Autowired
    private DispatchSequenceCounterRepository sequenceCounterRepository;

    private static ResponseEntity<?> badRequest(String message) {
        return ResponseEntity.badRequest().body(java.util.Map.of("message", message));
    }

    private static long trailingSequence(String value) {
        if (value == null) return 0L;
        var matcher = java.util.regex.Pattern.compile("(\\d+)$").matcher(value.trim());
        if (!matcher.find()) return 0L;
        try { return Long.parseLong(matcher.group(1)); } catch (Exception e) { return 0L; }
    }

    private synchronized DispatchSequenceCounter sequenceCounter() {
        return sequenceCounterRepository.findById(1L).orElseGet(() -> {
            DispatchSequenceCounter counter = new DispatchSequenceCounter();
            counter.setId(1L);
            long maxTrip = tripSheetRepository.findAll().stream()
                    .mapToLong(t -> trailingSequence(t.getTripNumber())).max().orElse(0L);
            long maxSlip = weighbridgeSlipRepository.findAll().stream()
                    .mapToLong(s -> trailingSequence(s.getSlipNumber())).max().orElse(0L);
            counter.setTripSeq(maxTrip);
            counter.setSlipSeq(maxSlip);
            return sequenceCounterRepository.save(counter);
        });
    }

    /** Next server-assigned trip number; monotonic even after deletes (BN-QA-222). */
    private synchronized String nextTripNumber() {
        DispatchSequenceCounter counter = sequenceCounter();
        long next = counter.getTripSeq() + 1;
        counter.setTripSeq(next);
        sequenceCounterRepository.save(counter);
        int year = java.time.LocalDate.now().getYear();
        return String.format("TRP-%d-%04d", year, next);
    }

    /** Next server-assigned weighbridge slip number; never reused after delete. */
    private synchronized String nextSlipNumber() {
        DispatchSequenceCounter counter = sequenceCounter();
        long next = counter.getSlipSeq() + 1;
        counter.setSlipSeq(next);
        sequenceCounterRepository.save(counter);
        int year = java.time.LocalDate.now().getYear();
        return String.format("WBS-%d-%04d", year, next);
    }

    private synchronized void bumpSlipCounterAtLeast(long seq) {
        if (seq <= 0) return;
        DispatchSequenceCounter counter = sequenceCounter();
        if (counter.getSlipSeq() < seq) {
            counter.setSlipSeq(seq);
            sequenceCounterRepository.save(counter);
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static boolean isValidPlate(String value) {
        if (isBlank(value)) return false;
        String clean = value.trim().toUpperCase(java.util.Locale.ROOT);
        return clean.matches("^[A-Z]{2}[\\s-]?\\d{1,2}([\\s-]?[A-Z]{1,3})?[\\s-]?\\d{1,4}$")
                || clean.matches("^\\d{2}[\\s-]?BH[\\s-]?\\d{4}[\\s-]?[A-Z]{1,2}$");
    }

    /**
     * Parses dispatch timestamps in any accepted format: ISO
     * (yyyy-MM-ddTHH:mm[:ss]), space-separated ISO, DD-MM-YYYY with
     * 12-hour AM/PM ("15-12-2026 02:10 PM"), DD-MM-YYYY 24-hour, and
     * date-only forms. Returns null when unparseable.
     */
    private static java.time.LocalDateTime tryParseDateTime(String value) {
        if (isBlank(value)) return null;
        String clean = value.trim();
        try { return java.time.LocalDateTime.parse(clean.replace(" ", "T")); } catch (Exception ignored) {}
        java.time.format.DateTimeFormatter[] patterns = {
                java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy hh:mm a", java.util.Locale.ENGLISH),
                java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy hh:mm:ss a", java.util.Locale.ENGLISH),
                java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm"),
                java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm:ss")
        };
        for (java.time.format.DateTimeFormatter fmt : patterns) {
            try { return java.time.LocalDateTime.parse(clean, fmt); } catch (Exception ignored) {}
        }
        java.time.LocalDate dateOnly = tryParseDateFlexible(clean);
        return dateOnly != null ? dateOnly.atStartOfDay() : null;
    }

    /** Canonical stored form for dispatch timestamps: ISO yyyy-MM-ddTHH:mm. */
    private static String normalizeTimestamp(String value) {
        java.time.LocalDateTime parsed = tryParseDateTime(value);
        if (parsed == null) return value;
        return parsed.format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"));
    }

    /** Parses ISO (YYYY-MM-DD) or DD-MM-YYYY into a LocalDate, or null. */
    private static java.time.LocalDate tryParseDateFlexible(String value) {
        if (isBlank(value)) return null;
        String clean = value.trim().split("T")[0].trim();
        if (clean.matches("^\\d{2}-\\d{2}-\\d{4}$")) {
            String[] p = clean.split("-");
            try { return java.time.LocalDate.of(Integer.parseInt(p[2]), Integer.parseInt(p[1]), Integer.parseInt(p[0])); }
            catch (Exception e) { return null; }
        }
        try { return java.time.LocalDate.parse(clean); } catch (Exception e) { return null; }
    }

    private ResponseEntity<?> validateTripSheet(VehicleTripSheet t) {
        if (isBlank(t.getOrigin())) return badRequest("Origin (Farm Lot) is required.");
        if (isBlank(t.getDestination())) return badRequest("Destination Plant is required.");
        if (isBlank(t.getAssignedVehicle()) || !isValidPlate(t.getAssignedVehicle())) {
            return badRequest("Please enter a valid Indian Vehicle Registration Number (e.g., TS 08 UB 7712).");
        }
        if (isBlank(t.getAssignedDriver())) return badRequest("Commercial Driver Allocated is required.");
        if (isBlank(t.getCargoCategory())) return badRequest("Cargo Classification is required.");
        if (t.getDispatchQtyMT() == null || !Double.isFinite(t.getDispatchQtyMT()) || t.getDispatchQtyMT() <= 0) {
            return badRequest("Dispatch Quantity must be greater than 0.");
        }
        if (isBlank(t.getDispatchDateTime()) || tryParseDateTime(t.getDispatchDateTime()) == null) {
            return badRequest("Dispatch Departure Timestamp is required and must be a valid date/time.");
        }
        return futureTimestampError(t.getDispatchDateTime(), "Dispatch Departure Timestamp");
    }

    private ResponseEntity<?> validateDriverDates(FleetDriver driver, boolean requireExpiry) {
        if (isBlank(driver.getLicenseExpiry())) {
            return requireExpiry ? badRequest("License Expiry is required (DD-MM-YYYY).") : null;
        }
        java.time.LocalDate parsed = tryParseDateFlexible(driver.getLicenseExpiry());
        if (parsed == null) {
            return badRequest("License Expiry must be a valid date in DD-MM-YYYY format.");
        }
        driver.setLicenseExpiry(parsed.toString());
        return null;
    }

    private static boolean isValidSlipNumber(String value) {
        return !isBlank(value) && value.trim().toUpperCase(java.util.Locale.ROOT)
                .matches("^(WBS|WB)-\\d{4}-\\d{3,6}$");
    }

    private ResponseEntity<?> validateTemperatureLog(TransitTemperatureLog log) {
        if (isBlank(log.getSensorTag()) || !log.getSensorTag().trim().toUpperCase(java.util.Locale.ROOT)
                .matches("^SNS-[A-Z]{2,4}-\\d{3,}$")) {
            return badRequest("Sensor Tag ID must use the format SNS-TMP-003 (e.g., SNS-TMP-003).");
        }
        log.setSensorTag(log.getSensorTag().trim().toUpperCase(java.util.Locale.ROOT));
        if (log.getCurrentTempC() == null || !Double.isFinite(log.getCurrentTempC())) {
            return badRequest("Current Temperature is required and must be numeric.");
        }
        if (log.getMaxThresholdC() == null || !Double.isFinite(log.getMaxThresholdC())) {
            return badRequest("Maximum Allowed Safe Temp is required and must be numeric.");
        }
        if (log.getAmbientTempC() == null || !Double.isFinite(log.getAmbientTempC())) {
            return badRequest("External Ambient Temperature is required and must be numeric.");
        }
        return null;
    }

    /**
     * Returns a 400 response when the timestamp parses and lies in the future.
     * "Now" is evaluated in Asia/Kolkata (users enter IST timestamps, while
     * the server runs in UTC — comparing naive IST input against UTC now
     * falsely rejected valid current times), with a 5-minute buffer.
     */
    private ResponseEntity<?> futureTimestampError(String value, String label) {
        if (value == null || value.isBlank()) return null;
        java.time.LocalDateTime parsed = tryParseDateTime(value);
        if (parsed == null) return null; // unparseable legacy values are not rejected here
        java.time.LocalDateTime nowKolkata = java.time.ZonedDateTime.now(java.time.ZoneId.of("Asia/Kolkata"))
                .toLocalDateTime().plusMinutes(5);
        if (parsed.isAfter(nowKolkata)) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message",
                    label + " cannot be a future date/time. Please select a date/time that is not after today (DD-MM-YYYY)."));
        }
        return null;
    }

    // --- Trip Sheets ---
    @GetMapping("/trip-sheets")
    public List<VehicleTripSheet> getTripSheets(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<VehicleTripSheet> list = tripSheetRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(t -> plantScopeService.isAnyPlantMatch(plantScope,
                            t.getPlantLocation(), t.getDestination(), t.getOrigin()))
                    .toList();
        }
        return list;
    }

    /** Preview of the next DB trip number (does not consume it; POST assigns authoritatively). */
    @GetMapping("/trip-sheets/next-number")
    public ResponseEntity<?> nextTripNumberPreview() {
        DispatchSequenceCounter counter = sequenceCounter();
        long maxExisting = tripSheetRepository.findAll().stream()
                .mapToLong(t -> trailingSequence(t.getTripNumber())).max().orElse(0L);
        long next = Math.max(counter.getTripSeq(), maxExisting) + 1;
        return ResponseEntity.ok(java.util.Map.of("tripNumber",
                String.format("TRP-%d-%04d", java.time.LocalDate.now().getYear(), next)));
    }

    /** Preview of the next DB weighbridge slip number (POST assigns authoritatively). */
    @GetMapping("/weighbridge-slips/next-number")
    public ResponseEntity<?> nextSlipNumberPreview() {
        DispatchSequenceCounter counter = sequenceCounter();
        long maxExisting = weighbridgeSlipRepository.findAll().stream()
                .mapToLong(s -> trailingSequence(s.getSlipNumber())).max().orElse(0L);
        long next = Math.max(counter.getSlipSeq(), maxExisting) + 1;
        return ResponseEntity.ok(java.util.Map.of("slipNumber",
                String.format("WBS-%d-%04d", java.time.LocalDate.now().getYear(), next)));
    }

    /** Preview of the next sensor tag (SNS-TMP-###) from the DB maximum. */
    @GetMapping("/temperature-logs/next-sensor-tag")
    public ResponseEntity<?> nextSensorTagPreview() {
        long maxExisting = temperatureLogRepository.findAll().stream()
                .mapToLong(l -> trailingSequence(l.getSensorTag())).max().orElse(0L);
        return ResponseEntity.ok(java.util.Map.of("sensorTag",
                String.format("SNS-TMP-%03d", maxExisting + 1)));
    }

    /**
     * Canonical plant stamp for dispatch records: plant-scoped users always
     * get their assigned plant (client value ignored); company users get
     * their chosen plant/destination. Guarantees the saved record passes
     * the GET list scope filter for its creator.
     */
    private String stampDispatchPlant(String requestedPlant, String destination) {
        String userPlant = plantScopeService.resolveUserPlantName();
        if (userPlant != null) return userPlant;
        if (requestedPlant != null && !requestedPlant.isBlank()) return requestedPlant;
        return destination;
    }

    @PostMapping("/trip-sheets")
    public ResponseEntity<?> createTripSheet(@RequestBody VehicleTripSheet tripSheet) {
        ResponseEntity<?> validationError = validateTripSheet(tripSheet);
        if (validationError != null) return validationError;
        tripSheet.setId(null);
        // Server is authoritative for trip numbering: always assign the next
        // monotonic number so deleted numbers are never reused (BN-QA-222).
        tripSheet.setTripNumber(nextTripNumber());
        tripSheet.setDispatchDateTime(normalizeTimestamp(tripSheet.getDispatchDateTime()));
        tripSheet.setPlantLocation(stampDispatchPlant(tripSheet.getPlantLocation(), tripSheet.getDestination()));
        return ResponseEntity.ok(tripSheetRepository.save(tripSheet));
    }

    @PutMapping("/trip-sheets/{id}")
    public ResponseEntity<?> updateTripSheet(@PathVariable Long id, @RequestBody VehicleTripSheet updated) {
        ResponseEntity<?> validationError = validateTripSheet(updated);
        if (validationError != null) return validationError;
        return tripSheetRepository.findById(id).map(existing -> {
            // Trip numbers are immutable once issued (weighbridge/temperature
            // records reference them); edits never renumber a trip.
            existing.setTripNumber(existing.getTripNumber());
            existing.setOrigin(updated.getOrigin());
            existing.setDestination(updated.getDestination());
            existing.setAssignedVehicle(updated.getAssignedVehicle());
            existing.setAssignedDriver(updated.getAssignedDriver());
            existing.setCargoCategory(updated.getCargoCategory());
            existing.setDispatchQtyMT(updated.getDispatchQtyMT());
            existing.setDispatchDateTime(normalizeTimestamp(updated.getDispatchDateTime()));
            existing.setStatus(updated.getStatus());
            existing.setPlantLocation(stampDispatchPlant(updated.getPlantLocation(), updated.getDestination()));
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
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<FleetDriver> list = driverRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(d -> plantScopeService.isPlantMatch(d.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/drivers")
    public ResponseEntity<?> createDriver(@RequestBody FleetDriver driver) {
        ResponseEntity<?> dateError = validateDriverDates(driver, true);
        if (dateError != null) return dateError;
        driver.setId(null);
        driver.setPlantLocation(stampDispatchPlant(driver.getPlantLocation(), null));
        return ResponseEntity.ok(driverRepository.save(driver));
    }

    @PutMapping("/drivers/{id}")
    public ResponseEntity<?> updateDriver(@PathVariable Long id, @RequestBody FleetDriver updated) {
        ResponseEntity<?> dateError = validateDriverDates(updated, false);
        if (dateError != null) return dateError;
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
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<LogisticsWeighbridgeSlip> list = weighbridgeSlipRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(w -> plantScopeService.isPlantMatch(w.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/weighbridge-slips")
    public ResponseEntity<?> createWeighbridgeSlip(@RequestBody LogisticsWeighbridgeSlip slip) {
        ResponseEntity<?> dateError = futureTimestampError(slip.getScaleTimestamp(), "Scale Timestamp");
        if (dateError != null) return dateError;
        // Slip Number (BN-QA-202): mandatory format WBS-YYYY-####. Blank or
        // already-used numbers get the next monotonic server number so a
        // deleted slip's number is never reused; malformed input is rejected.
        if (isBlank(slip.getSlipNumber())) {
            slip.setSlipNumber(nextSlipNumber());
        slip.setScaleTimestamp(normalizeTimestamp(slip.getScaleTimestamp()));
        } else if (!isValidSlipNumber(slip.getSlipNumber())) {
            return badRequest("Weighbridge Slip Number must use the format WBS-2026-0001.");
        } else {
            String clean = slip.getSlipNumber().trim().toUpperCase(java.util.Locale.ROOT);
            slip.setSlipNumber(clean);
            if (weighbridgeSlipRepository.existsBySlipNumberIgnoreCase(clean)) {
                slip.setSlipNumber(nextSlipNumber());
        slip.setScaleTimestamp(normalizeTimestamp(slip.getScaleTimestamp()));
            } else {
                bumpSlipCounterAtLeast(trailingSequence(clean));
            }
        }
        slip.setScaleTimestamp(normalizeTimestamp(slip.getScaleTimestamp()));
        slip.setId(null);
        slip.setPlantLocation(stampDispatchPlant(slip.getPlantLocation(), null));
        return ResponseEntity.ok(weighbridgeSlipRepository.save(slip));
    }

    @PutMapping("/weighbridge-slips/{id}")
    public ResponseEntity<?> updateWeighbridgeSlip(@PathVariable Long id, @RequestBody LogisticsWeighbridgeSlip updated) {
        ResponseEntity<?> dateError = futureTimestampError(updated.getScaleTimestamp(), "Scale Timestamp");
        if (dateError != null) return dateError;
        if (!isBlank(updated.getSlipNumber())) {
            if (!isValidSlipNumber(updated.getSlipNumber())) {
                return badRequest("Weighbridge Slip Number must use the format WBS-2026-0001.");
            }
            String clean = updated.getSlipNumber().trim().toUpperCase(java.util.Locale.ROOT);
            updated.setSlipNumber(clean);
            if (weighbridgeSlipRepository.existsBySlipNumberIgnoreCaseAndIdNot(clean, id)) {
                return ResponseEntity.status(409).body(java.util.Map.of("message",
                        "Already Exists: a weighbridge slip with this Slip Number already exists."));
            }
        }
        return weighbridgeSlipRepository.findById(id).map(existing -> {
            existing.setSlipNumber(updated.getSlipNumber());
            existing.setTripNumber(updated.getTripNumber());
            existing.setVehicleNo(updated.getVehicleNo());
            existing.setInboundGrossMT(updated.getInboundGrossMT());
            existing.setOutboundTareMT(updated.getOutboundTareMT());
            existing.setNetWeightMT(updated.getNetWeightMT());
            existing.setExpectedQtyMT(updated.getExpectedQtyMT());
            existing.setOperatorName(updated.getOperatorName());
            existing.setScaleTimestamp(normalizeTimestamp(updated.getScaleTimestamp()));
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
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<TransitTemperatureLog> list = temperatureLogRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(l -> plantScopeService.isPlantMatch(l.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/temperature-logs")
    public ResponseEntity<?> createTemperatureLog(@RequestBody TransitTemperatureLog log) {
        ResponseEntity<?> validationError = validateTemperatureLog(log);
        if (validationError != null) return validationError;
        ResponseEntity<?> dateError = futureTimestampError(log.getLogTimestamp(), "Log Timestamp");
        if (dateError != null) return dateError;
        log.setLogTimestamp(normalizeTimestamp(log.getLogTimestamp()));
        log.setId(null);
        log.setPlantLocation(stampDispatchPlant(log.getPlantLocation(), null));
        return ResponseEntity.ok(temperatureLogRepository.save(log));
    }

    @PutMapping("/temperature-logs/{id}")
    public ResponseEntity<?> updateTemperatureLog(@PathVariable Long id, @RequestBody TransitTemperatureLog updated) {
        ResponseEntity<?> validationError = validateTemperatureLog(updated);
        if (validationError != null) return validationError;
        ResponseEntity<?> dateError = futureTimestampError(updated.getLogTimestamp(), "Log Timestamp");
        if (dateError != null) return dateError;
        return temperatureLogRepository.findById(id).map(existing -> {
            existing.setSensorTag(updated.getSensorTag());
            existing.setTripNumber(updated.getTripNumber());
            existing.setCargoType(updated.getCargoType());
            existing.setCurrentTempC(updated.getCurrentTempC());
            existing.setMinThresholdC(updated.getMinThresholdC());
            existing.setMaxThresholdC(updated.getMaxThresholdC());
            existing.setAmbientTempC(updated.getAmbientTempC());
            existing.setLogTimestamp(normalizeTimestamp(updated.getLogTimestamp()));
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
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<RouteCorridor> list = routeCorridorRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(r -> plantScopeService.isAnyPlantMatch(plantScope,
                            r.getPlantLocation(), r.getDestination(), r.getOrigin()))
                    .toList();
        }
        return list;
    }

    private ResponseEntity<?> validateRoute(RouteCorridor route) {
        if (isBlank(route.getCorridorName())) return badRequest("Corridor Name is required.");
        if (isBlank(route.getCorridorCategory())) return badRequest("Corridor Category is required.");
        if (isBlank(route.getOrigin())) return badRequest("Origin is required.");
        if (isBlank(route.getDestination())) return badRequest("Destination is required.");
        if (isBlank(route.getAssignedVehicle())) return badRequest("Assigned Vehicle is required.");
        if (!isValidPlate(route.getAssignedVehicle())) {
            return badRequest("Please enter a valid Indian Vehicle Registration Number (e.g., TS 08 UB 7712).");
        }
        if (isBlank(route.getDriverName())) return badRequest("Driver Name is required.");
        if (route.getDistanceKm() == null || !Double.isFinite(route.getDistanceKm()) || route.getDistanceKm() <= 0) {
            return badRequest("Distance (Km) must be greater than 0.");
        }
        if (route.getSpeedKmh() != null && (!Double.isFinite(route.getSpeedKmh()) || route.getSpeedKmh() < 0)) {
            return badRequest("Speed (Kmh) cannot be negative.");
        }
        if (route.getTransitProgressPercent() != null
                && (route.getTransitProgressPercent() < 0 || route.getTransitProgressPercent() > 100)) {
            return badRequest("Transit Progress must be between 0 and 100.");
        }
        return null;
    }

    @PostMapping("/routes")
    public ResponseEntity<?> createRoute(@RequestBody RouteCorridor route) {
        ResponseEntity<?> validationError = validateRoute(route);
        if (validationError != null) return validationError;
        if (routeCorridorRepository.existsByCorridorNameIgnoreCase(route.getCorridorName().trim())) {
            return ResponseEntity.status(409).body(java.util.Map.of("message",
                    "Already Exists: a transit corridor with this name already exists."));
        }
        route.setId(null);
        route.setPlantLocation(stampDispatchPlant(route.getPlantLocation(), route.getDestination()));
        return ResponseEntity.ok(routeCorridorRepository.save(route));
    }

    @PutMapping("/routes/{id}")
    public ResponseEntity<?> updateRoute(@PathVariable Long id, @RequestBody RouteCorridor updated) {
        ResponseEntity<?> validationError = validateRoute(updated);
        if (validationError != null) return validationError;
        if (!isBlank(updated.getCorridorName())
                && routeCorridorRepository.existsByCorridorNameIgnoreCaseAndIdNot(updated.getCorridorName().trim(), id)) {
            return ResponseEntity.status(409).body(java.util.Map.of("message",
                    "Already Exists: a transit corridor with this name already exists."));
        }
        return routeCorridorRepository.findById(id).map(existing -> {
            if (updated.getCorridorName() != null) existing.setCorridorName(updated.getCorridorName());
            if (updated.getCorridorCategory() != null) existing.setCorridorCategory(updated.getCorridorCategory());
            if (updated.getBadgeColor() != null) existing.setBadgeColor(updated.getBadgeColor());
            if (updated.getOrigin() != null) existing.setOrigin(updated.getOrigin());
            if (updated.getDestination() != null) existing.setDestination(updated.getDestination());
            if (updated.getDistanceKm() != null) existing.setDistanceKm(updated.getDistanceKm());
            if (updated.getEstTransitTime() != null) existing.setEstTransitTime(updated.getEstTransitTime());
            if (updated.getHighwayRoute() != null) existing.setHighwayRoute(updated.getHighwayRoute());
            if (updated.getAssignedVehicle() != null) existing.setAssignedVehicle(updated.getAssignedVehicle());
            if (updated.getDriverName() != null) existing.setDriverName(updated.getDriverName());
            if (updated.getSpeedKmh() != null) existing.setSpeedKmh(updated.getSpeedKmh());
            if (updated.getEtaRemaining() != null) existing.setEtaRemaining(updated.getEtaRemaining());
            if (updated.getTransitProgressPercent() != null) existing.setTransitProgressPercent(updated.getTransitProgressPercent());
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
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
