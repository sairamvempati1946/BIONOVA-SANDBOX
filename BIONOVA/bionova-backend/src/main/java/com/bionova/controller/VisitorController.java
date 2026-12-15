package com.bionova.controller;

import com.bionova.entity.visitor.*;
import com.bionova.repository.visitor.*;
import com.bionova.service.PlantScopeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/visitors")
public class VisitorController {

    @Autowired
    private VisitorRecordRepository recordRepository;

    @Autowired
    private VisitorRequestRepository requestRepository;

    @Autowired
    private VisitorAppointmentRepository appointmentRepository;

    @Autowired
    private VisitorVehicleRepository vehicleRepository;

    @Autowired
    private VisitorMaterialInwardRepository materialInwardRepository;

    @Autowired
    private VisitorMaterialOutwardRepository materialOutwardRepository;

    @Autowired
    private VisitorSafetyClearanceRepository safetyClearanceRepository;

    @Autowired
    private VisitorConfigRepository configRepository;

    @Autowired
    private PlantScopeService plantScopeService;

    /**
     * Server-side mirror of the frontend visitor validation:
     * mobile must be 10 digits starting 6-9 (a leading 0 / extra digits are
     * rejected, not repaired) and Govt ID must match its document type.
     * Only validates values that are present, so legacy records stay editable.
     */
    private void validateVisitorContact(String phone, String govtIdType, String govtId) {
        validateVisitorContact(phone, govtIdType, govtId, false);
    }

    private void validateVisitorContact(String phone, String govtIdType, String govtId, boolean requireGovtId) {
        if (phone != null && !phone.isBlank()) {
            String digits = phone.replaceAll("\\D", "");
            if (digits.length() == 12 && digits.startsWith("91")) {
                digits = digits.substring(2);
            }
            if (!digits.matches("^[6-9]\\d{9}$")) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.BAD_REQUEST,
                        "Phone number must be 10 digits starting with 6, 7, 8, or 9.");
            }
        }
        // Legacy records embed the type in the stored string ("Aadhaar Card: 1234…");
        // derive it when the explicit type field is blank.
        String effectiveType = (govtIdType != null && !govtIdType.isBlank()) ? govtIdType
                : (govtId != null && govtId.contains(":") ? govtId.substring(0, govtId.indexOf(':')).trim() : null);
        boolean hasGovtId = govtId != null && !govtId.isBlank();
        if (requireGovtId && (!hasGovtId || effectiveType == null || effectiveType.isBlank())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Government ID Type and Number are required.");
        }
        if (effectiveType != null && !effectiveType.isBlank() && hasGovtId) {
            String type = effectiveType.toUpperCase(Locale.ROOT);
            String number = govtId.contains(":") ? govtId.substring(govtId.indexOf(':') + 1).trim() : govtId.trim();
            boolean valid;
            String message;
            if (type.contains("AADHAAR")) {
                valid = number.replaceAll("[\\s-]", "").matches("^[2-9]\\d{11}$");
                message = "Aadhaar Number must be exactly 12 digits starting with 2-9.";
            } else if (type.contains("PAN")) {
                valid = number.matches("(?i)^[A-Z]{5}\\d{4}[A-Z]$");
                message = "PAN Number must be in valid format (e.g., ABCDE1234F).";
            } else if (type.contains("PASSPORT")) {
                valid = number.replaceAll("[\\s-]", "").matches("(?i)^[A-Z]\\d{7}$");
                message = "Passport Number must be 1 letter followed by 7 digits.";
            } else if (type.contains("DRIVING") || type.contains("LICENSE") || type.contains("LICENCE")) {
                valid = number.toUpperCase(Locale.ROOT).matches("^(DL[:\\s-]*)?[A-Z]{2}[ -]?\\d{2}[ -]?(19|20)\\d{2}[ -]?\\d{6,7}$");
                message = "Driving License must be in valid format (e.g., TS09-2015-0048123).";
            } else if (type.contains("VOTER")) {
                valid = number.replaceAll("[\\s-]", "").matches("(?i)^[A-Z]{3}\\d{7}$");
                message = "Voter ID must be 3 letters followed by 7 digits (e.g., ABC1234567).";
            } else {
                valid = number.matches("^[A-Za-z0-9][A-Za-z0-9\\-/]{4,19}$");
                message = "Government ID must be 5-20 alphanumeric characters.";
            }
            if (!valid) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.BAD_REQUEST, message);
            }
        }
    }

    /**
     * Canonical plant stamping for every visitor submodule POST (mirrors the
     * records logic): plant-scoped users always get their assigned plant;
     * company users must pick a plant in their company scope (400 otherwise,
     * instead of silently saving a record their own list will hide).
     */
    private String stampPlant(String requestedPlant) {
        String userPlant = plantScopeService.resolveUserPlantName();
        if (userPlant != null) return userPlant;
        if (requestedPlant == null || requestedPlant.isBlank()) return requestedPlant;
        PlantScopeService.Scope scope = plantScopeService.resolveScope(null);
        if (plantScopeService.requiresFiltering(scope)
                && !plantScopeService.isPlantMatch(requestedPlant, scope)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Selected Plant is not available for your company. Please select a plant assigned to your company.");
        }
        return requestedPlant;
    }

    /** PUT plant guard: plant users stay in their plant; blank keeps existing. */
    private String guardedPlant(String existingPlant, String updatedPlant) {
        String userPlant = plantScopeService.resolveUserPlantName();
        if (userPlant != null) return userPlant;
        if (updatedPlant != null && !updatedPlant.isBlank()) return stampPlant(updatedPlant);
        return existingPlant;
    }

    /** Next server code PREFIX-YYYY-#### from the actual DB maximum. */
    private synchronized String nextVisitorCode(String prefix, List<String> existingCodes) {
        long max = 0;
        for (String code : existingCodes) {
            if (code == null) continue;
            var m = java.util.regex.Pattern.compile("(\\d+)$").matcher(code.trim());
            if (m.find()) {
                try { max = Math.max(max, Long.parseLong(m.group(1))); } catch (Exception ignored) {}
            }
        }
        return String.format("%s-%d-%04d", prefix, java.time.LocalDate.now().getYear(), max + 1);
    }

    // --- Dashboard Summary Stats ---
    @GetMapping("/dashboard-stats")
    public ResponseEntity<Map<String, Object>> getDashboardStats(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        Map<String, Object> stats = new HashMap<>();

        List<VisitorRecord> records = recordRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            records = records.stream().filter(r -> plantScopeService.isPlantMatch(r.getPlantLocation(), plantScope)).toList();
        }
        long insideCount = records.stream().filter(r -> {
            String st = r.getStatus() == null ? "" : r.getStatus().toLowerCase(Locale.ROOT).replaceAll("[_-]+", " ").trim();
            return st.equals("checked in") || st.equals("inside") || st.equals("inside plant");
        }).count();
        long overdueCount = records.stream().filter(r -> Boolean.TRUE.equals(r.getIsOverdue())).count();
        long expectedCount = records.stream().filter(r -> "Expected".equalsIgnoreCase(r.getStatus()) || "Approved".equalsIgnoreCase(r.getStatus())).count();
        long totalToday = records.size();

        List<VisitorRequest> requests = requestRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            requests = requests.stream().filter(r -> plantScopeService.isPlantMatch(r.getPlantLocation(), plantScope)).toList();
        }
        // Same pending definition as VisitorDashboard.jsx / ModulesSummaryService
        // (BN-QA-299): pending records + requests + appointments.
        java.util.function.Function<String, String> normStatus = s -> s == null ? ""
                : s.toLowerCase(Locale.ROOT).replaceAll("[_-]+", " ").trim();
        long pendingApprovals = records.stream().filter(r -> {
                    String st = normStatus.apply(r.getStatus());
                    return st.equals("pending approval") || st.equals("under review");
                }).count()
                + requests.stream().filter(r -> {
                    String st = normStatus.apply(r.getStatus());
                    return st.equals("pending approval") || st.equals("under review");
                }).count()
                + appointmentRepository.findAll().stream()
                .filter(a -> !plantScopeService.requiresFiltering(plantScope)
                        || plantScopeService.isPlantMatch(a.getPlantLocation(), plantScope))
                .filter(a -> {
                    String st = normStatus.apply(a.getStatus());
                    return st.equals("pending approval") || st.equals("under review") || st.equals("pending");
                }).count();

        List<VisitorVehicle> vehicles = vehicleRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            vehicles = vehicles.stream().filter(v -> plantScopeService.isPlantMatch(v.getPlantLocation(), plantScope)).toList();
        }
        long vehiclesInside = vehicles.stream().filter(v -> "Inside".equalsIgnoreCase(v.getStatus()) || "Inside Plant".equalsIgnoreCase(v.getStatus())).count();

        List<VisitorSafetyClearance> clearances = safetyClearanceRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            clearances = clearances.stream().filter(s -> plantScopeService.isPlantMatch(s.getPlantLocation(), plantScope)).toList();
        }
        long safetyCleared = clearances.stream().filter(s -> "Cleared".equalsIgnoreCase(s.getStatus())).count();

        stats.put("currentlyInside", insideCount);
        stats.put("overdueVisitors", overdueCount);
        stats.put("expectedToday", expectedCount);
        stats.put("totalVisitors", totalToday);
        stats.put("pendingApprovals", pendingApprovals);
        stats.put("vehiclesInside", vehiclesInside);
        stats.put("safetyCleared", safetyCleared);

        return ResponseEntity.ok(stats);
    }

    // --- 1. Visitor Records (Desk, Pass, Check-In, Check-Out, History) ---
    @GetMapping("/records")
    public List<VisitorRecord> getAllRecords(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<VisitorRecord> list = recordRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(r -> plantScopeService.isPlantMatch(r.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/records")
    public ResponseEntity<VisitorRecord> createRecord(@RequestBody VisitorRecord record) {
        validateVisitorContact(record.getPhone(), record.getGovtIdType(), record.getGovtId(), true);
        record.setId(null);
        // Stamp/validate plant against the caller's DB-derived scope so the
        // record is guaranteed visible in the scoped GET /records list
        // (BN-QA-075): plant employees always get their assigned plant;
        // company employees must pick one of their company's plants.
        PlantScopeService.Scope scope = plantScopeService.resolveScope(null);
        String userPlant = plantScopeService.resolveUserPlantName();
        if (userPlant != null) {
            record.setPlantLocation(userPlant);
        } else if (record.getPlantLocation() == null || record.getPlantLocation().isBlank()) {
            // company/unrestricted user with no plant chosen: keep blank
            // (company-wide legacy visibility), do not invent a plant.
        } else if (plantScopeService.requiresFiltering(scope)
                && !plantScopeService.isPlantMatch(record.getPlantLocation(), scope)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Selected Plant is not available for your company. Please select a plant assigned to your company.");
        }
        if (record.getPassNo() == null || record.getPassNo().isEmpty()
                || recordRepository.findByPassNo(record.getPassNo()).isPresent()) {
            // Never trust a client-generated pass number (scoped-list based
            // numbers collided across users against the unique column);
            // generate a fresh unique one server-side.
            String candidate;
            do {
                candidate = "VP-" + java.time.LocalDate.now().getYear() + "-" + System.currentTimeMillis();
            } while (recordRepository.findByPassNo(candidate).isPresent());
            record.setPassNo(candidate);
        }
        if (record.getStatus() == null) {
            record.setStatus("Expected");
        }
        return ResponseEntity.ok(recordRepository.save(record));
    }

    @PutMapping("/records/{id}")
    public ResponseEntity<VisitorRecord> updateRecord(@PathVariable Long id, @RequestBody VisitorRecord updated) {
        validateVisitorContact(updated.getPhone(), updated.getGovtIdType(), updated.getGovtId());
        String userPlant = plantScopeService.resolveUserPlantName();
        return recordRepository.findById(id).map(r -> {
            r.setName(updated.getName());
            r.setPhone(updated.getPhone());
            r.setEmail(updated.getEmail());
            r.setOrganization(updated.getOrganization());
            r.setVisitorType(updated.getVisitorType());
            // Plant-scoped users must not move a record out of their plant
            // scope (keeps the record visible in their scoped list).
            r.setPlantLocation(userPlant != null ? userPlant
                    : (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()
                        ? updated.getPlantLocation() : r.getPlantLocation()));
            r.setHostEmployee(updated.getHostEmployee());
            r.setDepartment(updated.getDepartment());
            r.setPurpose(updated.getPurpose());
            r.setExpectedInTime(updated.getExpectedInTime());
            r.setExpectedOutTime(updated.getExpectedOutTime());
            r.setActualInTime(updated.getActualInTime());
            r.setActualOutTime(updated.getActualOutTime());
            r.setStatus(updated.getStatus());
            r.setGovtIdType(updated.getGovtIdType());
            r.setGovtId(updated.getGovtId());
            r.setVehicleType(updated.getVehicleType());
            r.setVehicleNo(updated.getVehicleNo());
            r.setSafetyDisclaimerSigned(updated.getSafetyDisclaimerSigned());
            r.setPpeIssued(updated.getPpeIssued());
            r.setPpeItems(updated.getPpeItems());
            r.setBadgeRfid(updated.getBadgeRfid());
            r.setAssignedZones(updated.getAssignedZones());
            r.setEscortRequired(updated.getEscortRequired());
            r.setEscortName(updated.getEscortName());
            r.setIsOverdue(updated.getIsOverdue());
            r.setOverdueMinutes(updated.getOverdueMinutes());
            r.setRemarks(updated.getRemarks());
            return ResponseEntity.ok(recordRepository.save(r));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/records/{id}/check-in")
    public ResponseEntity<VisitorRecord> checkInVisitor(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        return recordRepository.findById(id).map(r -> {
            r.setStatus("Checked-In");
            r.setActualInTime(LocalDateTime.now().format(DateTimeFormatter.ofPattern("hh:mm a")));
            if (body != null) {
                if (body.get("badgeRfid") != null) r.setBadgeRfid(String.valueOf(body.get("badgeRfid")));
                if (body.get("ppeIssued") != null) r.setPpeIssued(Boolean.valueOf(String.valueOf(body.get("ppeIssued"))));
            }
            return ResponseEntity.ok(recordRepository.save(r));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/records/{id}/check-out")
    public ResponseEntity<VisitorRecord> checkOutVisitor(@PathVariable Long id) {
        return recordRepository.findById(id).map(r -> {
            r.setStatus("Checked-Out");
            r.setActualOutTime(LocalDateTime.now().format(DateTimeFormatter.ofPattern("hh:mm a")));
            return ResponseEntity.ok(recordRepository.save(r));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/records/{id}")
    public ResponseEntity<Void> deleteRecord(@PathVariable Long id) {
        if (!recordRepository.existsById(id)) return ResponseEntity.notFound().build();
        recordRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 2. Visit Requests & Approvals ---
    @GetMapping("/requests")
    public List<VisitorRequest> getAllRequests(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<VisitorRequest> list = requestRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(r -> plantScopeService.isPlantMatch(r.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/requests")
    public ResponseEntity<VisitorRequest> createRequest(@RequestBody VisitorRequest req) {
        validateVisitorContact(req.getPhone(), null, null);
        req.setId(null);
        req.setPlantLocation(stampPlant(req.getPlantLocation()));
        req.setReqCode(nextVisitorCode("REQ", requestRepository.findAll().stream().map(VisitorRequest::getReqCode).toList()));
        if (req.getStatus() == null) {
            req.setStatus("Pending");
        }
        return ResponseEntity.ok(requestRepository.save(req));
    }

    @PutMapping("/requests/{id}")
    public ResponseEntity<VisitorRequest> updateRequest(@PathVariable Long id, @RequestBody VisitorRequest updated) {
        validateVisitorContact(updated.getPhone(), null, null);
        return requestRepository.findById(id).map(r -> {
            r.setRequesterName(updated.getRequesterName());
            r.setOrganization(updated.getOrganization());
            r.setEmail(updated.getEmail());
            r.setPhone(updated.getPhone());
            r.setVisitorCategory(updated.getVisitorCategory());
            r.setHostName(updated.getHostName());
            r.setPlantLocation(guardedPlant(r.getPlantLocation(), updated.getPlantLocation()));
            r.setRequestedDate(updated.getRequestedDate());
            r.setRequestedTime(updated.getRequestedTime());
            r.setPurpose(updated.getPurpose());
            r.setVisitorCount(updated.getVisitorCount());
            r.setStatus(updated.getStatus());
            r.setRejectionReason(updated.getRejectionReason());
            return ResponseEntity.ok(requestRepository.save(r));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/requests/{id}/status")
    public ResponseEntity<VisitorRequest> updateRequestStatus(@PathVariable Long id, @RequestParam String status, @RequestParam(required = false) String reason) {
        return requestRepository.findById(id).map(r -> {
            r.setStatus(status);
            if (reason != null) r.setRejectionReason(reason);
            return ResponseEntity.ok(requestRepository.save(r));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/requests/{id}")
    public ResponseEntity<Void> deleteRequest(@PathVariable Long id) {
        if (!requestRepository.existsById(id)) return ResponseEntity.notFound().build();
        requestRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 3. Appointments ---
    @GetMapping("/appointments")
    public List<VisitorAppointment> getAllAppointments(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<VisitorAppointment> list = appointmentRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(a -> plantScopeService.isPlantMatch(a.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/appointments")
    public ResponseEntity<VisitorAppointment> createAppointment(@RequestBody VisitorAppointment apt) {
        validateVisitorContact(apt.getPhone(), null, null);
        apt.setId(null);
        apt.setPlantLocation(stampPlant(apt.getPlantLocation()));
        apt.setAptCode(nextVisitorCode("APT", appointmentRepository.findAll().stream().map(VisitorAppointment::getAptCode).toList()));
        if (apt.getStatus() == null) apt.setStatus("Scheduled");
        return ResponseEntity.ok(appointmentRepository.save(apt));
    }

    @PutMapping("/appointments/{id}")
    public ResponseEntity<VisitorAppointment> updateAppointment(@PathVariable Long id, @RequestBody VisitorAppointment updated) {
        validateVisitorContact(updated.getPhone(), null, null);
        return appointmentRepository.findById(id).map(a -> {
            a.setVisitorName(updated.getVisitorName());
            a.setOrganization(updated.getOrganization());
            a.setPhone(updated.getPhone());
            a.setHostEmployee(updated.getHostEmployee());
            a.setPlantLocation(guardedPlant(a.getPlantLocation(), updated.getPlantLocation()));
            a.setScheduledDate(updated.getScheduledDate());
            a.setScheduledTime(updated.getScheduledTime());
            a.setVenue(updated.getVenue());
            a.setType(updated.getType());
            a.setStatus(updated.getStatus());
            a.setSendNotification(updated.getSendNotification());
            a.setRemarks(updated.getRemarks());
            return ResponseEntity.ok(appointmentRepository.save(a));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/appointments/{id}")
    public ResponseEntity<Void> deleteAppointment(@PathVariable Long id) {
        if (!appointmentRepository.existsById(id)) return ResponseEntity.notFound().build();
        appointmentRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 4. Vehicles ---
    @GetMapping("/vehicles")
    public List<VisitorVehicle> getAllVehicles(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<VisitorVehicle> list = vehicleRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(v -> plantScopeService.isPlantMatch(v.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    /** Indian vehicle plate (standard RTO or Bharat series) validation. */
    private void validateVehiclePlateValue(String value, String label, boolean required) {
        if (value == null || value.isBlank()) {
            if (required) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.BAD_REQUEST, label + " is mandatory.");
            }
            return;
        }
        String plate = value.trim().toUpperCase(Locale.ROOT);
        boolean isRtoPlate = plate.matches("^[A-Z]{2}[ -]?[0-9]{1,2}[ -]?[A-Z]{1,3}[ -]?[0-9]{4}$");
        boolean isBhPlate = plate.matches("^[0-9]{2}[ -]?BH[ -]?[0-9]{4}[ -]?[A-Z]{1,2}$");
        if (!isRtoPlate && !isBhPlate) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    label + " must be a valid Indian Vehicle Number (e.g., TS 08 UB 7712 or 22 BH 1234 AA).");
        }
    }

    /** Driver phone (strict 10-digit) + driving licence format, checked when present. */
    private void validateVehicleEntry(String phone, String licenseNo) {
        validateVisitorContact(phone, null, null);
        if (licenseNo != null && !licenseNo.isBlank()) {
            String lic = licenseNo.trim().toUpperCase(Locale.ROOT);
            if (!lic.matches("^(DL[:\\s-]*)?[A-Z]{2}[ -]?\\d{2}[ -]?(19|20)\\d{2}[ -]?\\d{6,7}$")) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.BAD_REQUEST,
                        "Driver License Number must be in valid format (e.g., TS09-2015-0048123).");
            }
        }
    }

    private void validateSafetyOfficer(String inductedBy) {
        if (inductedBy == null || inductedBy.isBlank()) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Induction Officer (HSE) is mandatory.");
        }
    }

    @PostMapping("/vehicles")
    public ResponseEntity<VisitorVehicle> createVehicle(@RequestBody VisitorVehicle v) {
        validateVehicleEntry(v.getPhone(), v.getLicenseNo());
        validateVehiclePlateValue(v.getVehicleNo(), "Vehicle Number", true);
        v.setId(null);
        v.setPlantLocation(stampPlant(v.getPlantLocation()));
        if (v.getStatus() == null || v.getStatus().isBlank()) v.setStatus("Inside Plant");
        if (v.getGateInTime() == null || v.getGateInTime().isBlank()) {
            v.setGateInTime(LocalDateTime.now().format(DateTimeFormatter.ofPattern("hh:mm a")));
        }
        return ResponseEntity.ok(vehicleRepository.save(v));
    }

    @PutMapping("/vehicles/{id}")
    public ResponseEntity<VisitorVehicle> updateVehicle(@PathVariable Long id, @RequestBody VisitorVehicle updated) {
        validateVehiclePlateValue(updated.getVehicleNo(), "Vehicle Number", true);
        validateVehicleEntry(updated.getPhone(), updated.getLicenseNo());
        return vehicleRepository.findById(id).map(v -> {
            v.setVehicleNo(updated.getVehicleNo());
            v.setType(updated.getType());
            v.setDriverName(updated.getDriverName());
            v.setPhone(updated.getPhone());
            v.setLicenseNo(updated.getLicenseNo());
            v.setPurpose(updated.getPurpose());
            v.setConsignmentWeight(updated.getConsignmentWeight());
            v.setSparkArrestorVerified(updated.getSparkArrestorVerified());
            v.setGateInTime(updated.getGateInTime());
            v.setGateOutTime(updated.getGateOutTime());
            v.setStatus(updated.getStatus());
            v.setParkingBay(updated.getParkingBay());
            v.setWeighbridgeSlipNo(updated.getWeighbridgeSlipNo());
            v.setPlantLocation(guardedPlant(v.getPlantLocation(), updated.getPlantLocation()));
            return ResponseEntity.ok(vehicleRepository.save(v));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/vehicles/{id}")
    public ResponseEntity<Void> deleteVehicle(@PathVariable Long id) {
        if (!vehicleRepository.existsById(id)) return ResponseEntity.notFound().build();
        vehicleRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 5. Material Inward ---
    @GetMapping("/material-inward")
    public List<VisitorMaterialInward> getAllMaterialInward(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<VisitorMaterialInward> list = materialInwardRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(m -> plantScopeService.isPlantMatch(m.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/material-inward")
    public ResponseEntity<VisitorMaterialInward> createMaterialInward(@RequestBody VisitorMaterialInward mat) {
        validateVehiclePlateValue(mat.getDeliveryCarrier(), "Vehicle Number", true);
        mat.setId(null);
        mat.setPlantLocation(stampPlant(mat.getPlantLocation()));
        mat.setInwardCode(nextVisitorCode("MIN", materialInwardRepository.findAll().stream().map(VisitorMaterialInward::getInwardCode).toList()));
        if (mat.getStatus() == null) mat.setStatus("Received");
        return ResponseEntity.ok(materialInwardRepository.save(mat));
    }

    @PutMapping("/material-inward/{id}")
    public ResponseEntity<VisitorMaterialInward> updateMaterialInward(@PathVariable Long id, @RequestBody VisitorMaterialInward updated) {
        validateVehiclePlateValue(updated.getDeliveryCarrier(), "Vehicle Number", true);
        return materialInwardRepository.findById(id).map(m -> {
            m.setDate(updated.getDate());
            m.setTime(updated.getTime());
            m.setItemDescription(updated.getItemDescription());
            m.setQuantity(updated.getQuantity());
            m.setPoChallanNo(updated.getPoChallanNo());
            m.setVendorName(updated.getVendorName());
            m.setDeliveryCarrier(updated.getDeliveryCarrier());
            m.setReceivingDepartment(updated.getReceivingDepartment());
            m.setType(updated.getType());
            m.setInspectorName(updated.getInspectorName());
            m.setStatus(updated.getStatus());
            m.setPlantLocation(guardedPlant(m.getPlantLocation(), updated.getPlantLocation()));
            return ResponseEntity.ok(materialInwardRepository.save(m));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/material-inward/{id}")
    public ResponseEntity<Void> deleteMaterialInward(@PathVariable Long id) {
        if (!materialInwardRepository.existsById(id)) return ResponseEntity.notFound().build();
        materialInwardRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 6. Material Outward ---
    @GetMapping("/material-outward")
    public List<VisitorMaterialOutward> getAllMaterialOutward(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<VisitorMaterialOutward> list = materialOutwardRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(m -> plantScopeService.isPlantMatch(m.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/material-outward")
    public ResponseEntity<VisitorMaterialOutward> createMaterialOutward(@RequestBody VisitorMaterialOutward mat) {
        validateVehiclePlateValue(mat.getVehicleNo(), "Vehicle Number", true);
        mat.setId(null);
        mat.setPlantLocation(stampPlant(mat.getPlantLocation()));
        mat.setOutwardCode(nextVisitorCode("MOUT", materialOutwardRepository.findAll().stream().map(VisitorMaterialOutward::getOutwardCode).toList()));
        if (mat.getStatus() == null) mat.setStatus("Dispatched");
        return ResponseEntity.ok(materialOutwardRepository.save(mat));
    }

    @PutMapping("/material-outward/{id}")
    public ResponseEntity<VisitorMaterialOutward> updateMaterialOutward(@PathVariable Long id, @RequestBody VisitorMaterialOutward updated) {
        validateVehiclePlateValue(updated.getVehicleNo(), "Vehicle Number", true);
        return materialOutwardRepository.findById(id).map(m -> {
            m.setDate(updated.getDate());
            m.setTime(updated.getTime());
            m.setItemDescription(updated.getItemDescription());
            m.setQuantity(updated.getQuantity());
            m.setDispatchChallanNo(updated.getDispatchChallanNo());
            m.setRecipient(updated.getRecipient());
            m.setVehicleNo(updated.getVehicleNo());
            m.setType(updated.getType());
            m.setAuthorizedBy(updated.getAuthorizedBy());
            m.setGateSignOffTime(updated.getGateSignOffTime());
            m.setStatus(updated.getStatus());
            m.setPlantLocation(guardedPlant(m.getPlantLocation(), updated.getPlantLocation()));
            return ResponseEntity.ok(materialOutwardRepository.save(m));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/material-outward/{id}")
    public ResponseEntity<Void> deleteMaterialOutward(@PathVariable Long id) {
        if (!materialOutwardRepository.existsById(id)) return ResponseEntity.notFound().build();
        materialOutwardRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 7. Safety Clearances ---
    @GetMapping("/safety-clearances")
    public List<VisitorSafetyClearance> getAllSafetyClearances(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<VisitorSafetyClearance> list = safetyClearanceRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(s -> plantScopeService.isPlantMatch(s.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/safety-clearances")
    public ResponseEntity<VisitorSafetyClearance> createSafetyClearance(@RequestBody VisitorSafetyClearance sc) {
        validateSafetyOfficer(sc.getInductedBy());
        sc.setId(null);
        sc.setPlantLocation(stampPlant(sc.getPlantLocation()));
        sc.setClearanceCode(nextVisitorCode("SAF", safetyClearanceRepository.findAll().stream().map(VisitorSafetyClearance::getClearanceCode).toList()));
        if (sc.getStatus() == null) sc.setStatus("Cleared");
        return ResponseEntity.ok(safetyClearanceRepository.save(sc));
    }

    @PutMapping("/safety-clearances/{id}")
    public ResponseEntity<VisitorSafetyClearance> updateSafetyClearance(@PathVariable Long id, @RequestBody VisitorSafetyClearance updated) {
        validateSafetyOfficer(updated.getInductedBy());
        return safetyClearanceRepository.findById(id).map(s -> {
            s.setVisitorName(updated.getVisitorName());
            s.setOrganization(updated.getOrganization());
            s.setInductedBy(updated.getInductedBy());
            s.setInductionDate(updated.getInductionDate());
            s.setInductionTime(updated.getInductionTime());
            s.setHazardBriefingCompleted(updated.getHazardBriefingCompleted());
            s.setPpeChecklist(updated.getPpeChecklist());
            s.setEmergencyBriefed(updated.getEmergencyBriefed());
            s.setStatus(updated.getStatus());
            s.setPlantLocation(guardedPlant(s.getPlantLocation(), updated.getPlantLocation()));
            return ResponseEntity.ok(safetyClearanceRepository.save(s));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/safety-clearances/{id}")
    public ResponseEntity<Void> deleteSafetyClearance(@PathVariable Long id) {
        if (!safetyClearanceRepository.existsById(id)) return ResponseEntity.notFound().build();
        safetyClearanceRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 8. Plant Visitor Configurations ---
    @GetMapping("/config")
    public ResponseEntity<VisitorConfig> getConfig() {
        String userPlant = plantScopeService.resolveUserPlantName();
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(null);
        List<VisitorConfig> configs = configRepository.findAll();
        // Deterministic row selection (lowest id first) in GET and PUT alike:
        // heap order changes after UPDATE, so unsorted findFirst could return
        // different duplicate config rows between calls.
        configs.sort(java.util.Comparator.comparing(c -> c.getId() == null ? Long.MAX_VALUE : c.getId()));
        Optional<VisitorConfig> matched = configs.stream()
                .filter(c -> plantScopeService.isPlantMatch(c.getPlantName(), plantScope))
                .findFirst();
        if (matched.isPresent()) {
            return ResponseEntity.ok(matched.get());
        }
        if (!configs.isEmpty() && plantScopeService.requiresFiltering(plantScope)) {
            return ResponseEntity.notFound().build();
        }
        if (configs.isEmpty()) {
            VisitorConfig c = new VisitorConfig();
            c.setPlantName(userPlant != null && !userPlant.isBlank()
                    ? userPlant
                    : (plantScopeService.isCompanyScope(plantScope) ? null : "BioNova Biogas Complex"));
            c.setMaxPassDurationHours(8);
            c.setGateOpeningTime("06:00 AM");
            c.setGateClosingTime("10:00 PM");
            c.setAutoOverdueThresholdMinutes(30);
            c.setRequireGovtId(true);
            c.setRequireSafetyInduction(true);
            c.setRequireHostApprovalForVendors(true);
            return ResponseEntity.ok(configRepository.save(c));
        }
        return ResponseEntity.ok(configs.get(0));
    }

    @PutMapping("/config")
    public ResponseEntity<VisitorConfig> updateConfig(@RequestBody VisitorConfig updated) {
        String userPlant = plantScopeService.resolveUserPlantName();
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(updated.getPlantName());
        List<VisitorConfig> configs = configRepository.findAll();
        configs.sort(java.util.Comparator.comparing(c -> c.getId() == null ? Long.MAX_VALUE : c.getId()));
        Optional<VisitorConfig> matched = configs.stream()
                .filter(cfg -> plantScopeService.isPlantMatch(cfg.getPlantName(), plantScope))
                .findFirst();
        VisitorConfig c = matched.orElseGet(() ->
                !configs.isEmpty() && !plantScopeService.requiresFiltering(plantScope)
                        ? configs.get(0)
                        : new VisitorConfig());
        if (updated.getPlantName() != null && !updated.getPlantName().isBlank()) {
            c.setPlantName(updated.getPlantName());
        } else if (userPlant != null) {
            c.setPlantName(userPlant);
        } else if (!plantScopeService.isCompanyScope(plantScope) && c.getPlantName() == null) {
            c.setPlantName("BioNova Biogas Complex");
        }
        if (updated.getMaxPassDurationHours() != null) c.setMaxPassDurationHours(updated.getMaxPassDurationHours());
        if (updated.getGateOpeningTime() != null) c.setGateOpeningTime(updated.getGateOpeningTime());
        if (updated.getGateClosingTime() != null) c.setGateClosingTime(updated.getGateClosingTime());
        if (updated.getAutoOverdueThresholdMinutes() != null) c.setAutoOverdueThresholdMinutes(updated.getAutoOverdueThresholdMinutes());
        if (updated.getRequireGovtId() != null) c.setRequireGovtId(updated.getRequireGovtId());
        if (updated.getRequireSafetyInduction() != null) c.setRequireSafetyInduction(updated.getRequireSafetyInduction());
        if (updated.getRequireHostApprovalForVendors() != null) c.setRequireHostApprovalForVendors(updated.getRequireHostApprovalForVendors());
        if (updated.getBlacklistedVisitors() != null) c.setBlacklistedVisitors(updated.getBlacklistedVisitors());
        return ResponseEntity.ok(configRepository.save(c));
    }
}
