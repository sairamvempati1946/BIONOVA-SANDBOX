package com.bionova.controller;

import com.bionova.entity.dispatchlogistics.DispatchSequenceCounter;
import com.bionova.entity.dpr.DprRecord;
import com.bionova.entity.Employee;
import com.bionova.repository.EmployeeRepository;
import com.bionova.repository.dispatchlogistics.DispatchSequenceCounterRepository;
import com.bionova.repository.dpr.DprRecordRepository;
import com.bionova.service.PlantScopeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dpr")
public class DprController {

    @Autowired
    private DprRecordRepository dprRepository;

    @Autowired
    private PlantScopeService plantScopeService;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private DispatchSequenceCounterRepository sequenceCounterRepository;

    /**
     * Server-assigned DPR id: DPR-YYYYMMDD-#### from the shared monotonic
     * counter (seeded from the current DB maximum), so deleted same-day
     * records never cause an id collision/merge-overwrite (BN-QA-271/298 follow-up).
     */
    private synchronized String nextDprId() {
        DispatchSequenceCounter counter = sequenceCounterRepository.findById(1L).orElseGet(() -> {
            DispatchSequenceCounter c = new DispatchSequenceCounter();
            c.setId(1L);
            return sequenceCounterRepository.save(c);
        });
        long maxExisting = dprRepository.findAll().stream()
                .map(r -> r.getId() == null ? "" : r.getId())
                .map(id -> {
                    var m = java.util.regex.Pattern.compile("(\\d+)$").matcher(id.trim());
                    if (!m.find()) return 0L;
                    try { return Long.parseLong(m.group(1)); } catch (Exception e) { return 0L; }
                })
                .mapToLong(Long::longValue).max().orElse(0L);
        long current = counter.getDprSeq() == null ? 0L : counter.getDprSeq();
        long next = Math.max(current, maxExisting) + 1;
        counter.setDprSeq(next);
        sequenceCounterRepository.save(counter);
        String datePart = java.time.LocalDate.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd"));
        return String.format("DPR-%s-%04d", datePart, next);
    }

    @GetMapping
    public ResponseEntity<List<DprRecord>> getAll(@RequestParam(required = false) String plantLocation) {
        String actorName = getCurrentActorName();
        if (actorName.isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        // Visibility is governed by plant/company scope (same as the dashboard
        // summary count), NOT by whether the viewer's name appears in the
        // audit trail — that actor filter hid other engineers' DPRs from the
        // register and made its count diverge from the dashboard (BN-QA-298).
        List<DprRecord> list = dprRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            list = list.stream()
                    .filter(d -> plantScopeService.isPlantMatch(d.getPlantLocation(), d.getProjectName(), plantScope))
                    .toList();
        }
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<DprRecord> getById(@PathVariable String id) {
        String actorName = getCurrentActorName();
        if (actorName.isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(null);
        return dprRepository.findById(id)
                .filter(record -> plantScopeService.isPlantMatch(record.getPlantLocation(), record.getProjectName(), plantScope))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    private String getCurrentActorName() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || authentication.getName() == null || authentication.getName().isBlank()
                || "anonymousUser".equalsIgnoreCase(authentication.getName())) {
            return "";
        }
        Employee employee = employeeRepository.findByEmail(authentication.getName()).orElse(null);
        if (employee == null) return "";
        return ((employee.getFirstName() == null ? "" : employee.getFirstName().trim()) + " "
                + (employee.getLastName() == null ? "" : employee.getLastName().trim())).trim();
    }

    @PostMapping
    public ResponseEntity<DprRecord> create(@RequestBody DprRecord record) {
        // Always assign the next server id: a client-supplied id that already
        // exists would otherwise merge-overwrite that DPR via JPA save().
        record.setId(nextDprId());
        if (record.getPlantLocation() == null || record.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) record.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(dprRepository.save(record));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DprRecord> update(@PathVariable String id, @RequestBody DprRecord updated) {
        return dprRepository.findById(id).map(existing -> {
            // Null-guard scalars so partial updates never wipe untouched fields.
            if (updated.getDate() != null) existing.setDate(updated.getDate());
            if (updated.getShift() != null) existing.setShift(updated.getShift());
            if (updated.getProjectName() != null) existing.setProjectName(updated.getProjectName());
            if (updated.getContractor() != null) existing.setContractor(updated.getContractor());
            if (updated.getEngineer() != null) existing.setEngineer(updated.getEngineer());
            if (updated.getWeather() != null) existing.setWeather(updated.getWeather());
            if (updated.getWorkableDay() != null) existing.setWorkableDay(updated.getWorkableDay());
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
            if (updated.getSubmittedAt() != null) existing.setSubmittedAt(updated.getSubmittedAt());
            if (updated.getApprovedBy() != null) existing.setApprovedBy(updated.getApprovedBy());
            if (updated.getApprovedAt() != null) existing.setApprovedAt(updated.getApprovedAt());
            if (updated.getPmRemarks() != null) existing.setPmRemarks(updated.getPmRemarks());
            if (updated.getTomorrowPlan() != null) existing.setTomorrowPlan(updated.getTomorrowPlan());
            if (updated.getPlantLocation() != null && !updated.getPlantLocation().isBlank()) {
                existing.setPlantLocation(updated.getPlantLocation());
            }
            if (updated.getActivities() != null) existing.setActivities(updated.getActivities());
            if (updated.getManpower() != null) existing.setManpower(updated.getManpower());
            if (updated.getEquipment() != null) existing.setEquipment(updated.getEquipment());
            if (updated.getMaterials() != null) existing.setMaterials(updated.getMaterials());
            if (updated.getHse() != null) existing.setHse(updated.getHse());
            if (updated.getPhotos() != null) existing.setPhotos(updated.getPhotos());
            if (updated.getAuditTrail() != null) existing.setAuditTrail(updated.getAuditTrail());
            return ResponseEntity.ok(dprRepository.save(existing));
        // No upsert on PUT: updating a missing DPR must 404, not silently
        // create a phantom record under a client-chosen id.
        }).orElse(ResponseEntity.notFound().build());
    }

    /** Only a DPR awaiting approval may transition; returns an error response or null. */
    private ResponseEntity<?> transitionError(DprRecord record, boolean requireRemarks, String remarks) {
        if (!"Pending Approval".equalsIgnoreCase(record.getStatus() == null ? "" : record.getStatus().trim())) {
            return ResponseEntity.badRequest().body(Map.of("message",
                    "Only a DPR in 'Pending Approval' status can be approved, returned or rejected (current: "
                            + record.getStatus() + ")."));
        }
        if (requireRemarks && (remarks == null || remarks.isBlank())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Remarks are required to return/reject a DPR."));
        }
        return null;
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<?> approve(@PathVariable String id, @RequestBody(required = false) Map<String, Object> body) {
        String remarks = body != null && body.containsKey("remarks") ? (String) body.get("remarks") : "";
        String actorName = body != null && body.containsKey("actorName") ? (String) body.get("actorName") : "Project Manager";
        String nowStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

        return dprRepository.findById(id).map(existing -> {
            ResponseEntity<?> transitionError = transitionError(existing, false, remarks);
            if (transitionError != null) return transitionError;
            existing.setStatus("Approved");
            existing.setApprovedBy(actorName);
            existing.setApprovedAt(nowStr);
            if (remarks != null && !remarks.isEmpty()) existing.setPmRemarks(remarks);
            return ResponseEntity.ok(dprRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/return")
    public ResponseEntity<?> returnDpr(@PathVariable String id, @RequestBody(required = false) Map<String, Object> body) {
        String remarks = body != null && body.containsKey("remarks") ? (String) body.get("remarks") : "";
        return dprRepository.findById(id).map(existing -> {
            ResponseEntity<?> transitionError = transitionError(existing, true, remarks);
            if (transitionError != null) return transitionError;
            existing.setStatus("Returned");
            if (remarks != null && !remarks.isEmpty()) existing.setPmRemarks(remarks);
            return ResponseEntity.ok(dprRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<?> rejectDpr(@PathVariable String id, @RequestBody(required = false) Map<String, Object> body) {
        String remarks = body != null && body.containsKey("remarks") ? (String) body.get("remarks") : "";
        return dprRepository.findById(id).map(existing -> {
            ResponseEntity<?> transitionError = transitionError(existing, true, remarks);
            if (transitionError != null) return transitionError;
            existing.setStatus("Rejected");
            if (remarks != null && !remarks.isEmpty()) existing.setPmRemarks(remarks);
            return ResponseEntity.ok(dprRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        if (!dprRepository.existsById(id)) return ResponseEntity.notFound().build();
        dprRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
