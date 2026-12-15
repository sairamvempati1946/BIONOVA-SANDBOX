package com.bionova.controller;

import com.bionova.entity.dpr.DprRecord;
import com.bionova.entity.Employee;
import com.bionova.repository.EmployeeRepository;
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
        if (record.getId() == null || record.getId().trim().isEmpty()) {
            record.setId("DPR-" + System.currentTimeMillis());
        }
        if (record.getPlantLocation() == null || record.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) record.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(dprRepository.save(record));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DprRecord> update(@PathVariable String id, @RequestBody DprRecord updated) {
        return dprRepository.findById(id).map(existing -> {
            existing.setDate(updated.getDate());
            existing.setShift(updated.getShift());
            existing.setProjectName(updated.getProjectName());
            existing.setContractor(updated.getContractor());
            existing.setEngineer(updated.getEngineer());
            existing.setWeather(updated.getWeather());
            existing.setWorkableDay(updated.getWorkableDay());
            existing.setStatus(updated.getStatus());
            existing.setSubmittedAt(updated.getSubmittedAt());
            existing.setApprovedBy(updated.getApprovedBy());
            existing.setApprovedAt(updated.getApprovedAt());
            existing.setPmRemarks(updated.getPmRemarks());
            existing.setTomorrowPlan(updated.getTomorrowPlan());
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
        }).orElseGet(() -> {
            updated.setId(id);
            if (updated.getPlantLocation() == null || updated.getPlantLocation().isBlank()) {
                String userPlant = plantScopeService.resolveUserPlantName();
                if (userPlant != null) updated.setPlantLocation(userPlant);
            }
            return ResponseEntity.ok(dprRepository.save(updated));
        });
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<DprRecord> approve(@PathVariable String id, @RequestBody(required = false) Map<String, Object> body) {
        String remarks = body != null && body.containsKey("remarks") ? (String) body.get("remarks") : "";
        String actorName = body != null && body.containsKey("actorName") ? (String) body.get("actorName") : "Project Manager";
        String nowStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

        return dprRepository.findById(id).map(existing -> {
            existing.setStatus("Approved");
            existing.setApprovedBy(actorName);
            existing.setApprovedAt(nowStr);
            if (remarks != null && !remarks.isEmpty()) existing.setPmRemarks(remarks);
            return ResponseEntity.ok(dprRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/return")
    public ResponseEntity<DprRecord> returnDpr(@PathVariable String id, @RequestBody(required = false) Map<String, Object> body) {
        String remarks = body != null && body.containsKey("remarks") ? (String) body.get("remarks") : "";
        return dprRepository.findById(id).map(existing -> {
            existing.setStatus("Returned");
            if (remarks != null && !remarks.isEmpty()) existing.setPmRemarks(remarks);
            return ResponseEntity.ok(dprRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<DprRecord> rejectDpr(@PathVariable String id, @RequestBody(required = false) Map<String, Object> body) {
        String remarks = body != null && body.containsKey("remarks") ? (String) body.get("remarks") : "";
        return dprRepository.findById(id).map(existing -> {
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
