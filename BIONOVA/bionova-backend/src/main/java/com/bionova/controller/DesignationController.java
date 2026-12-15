package com.bionova.controller;

import com.bionova.entity.DesignationMaster;
import com.bionova.repository.DesignationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DesignationController {

    @Autowired
    private DesignationRepository designationRepository;

    @Autowired
    private com.bionova.service.MasterDataService masterDataService;

    @GetMapping("/designations")
    public List<DesignationMaster> getDesignations() {
        return masterDataService.getAllDesignations();
    }

    private ResponseEntity<?> conflict(String message) {
        return ResponseEntity.status(409).body(java.util.Map.of("message", message));
    }

    private ResponseEntity<?> duplicateError(DesignationMaster candidate, Integer excludeId) {
        for (DesignationMaster existing : designationRepository.findAll()) {
            if (excludeId != null && excludeId.equals(existing.getDesigId())) continue;
            if (candidate.getDesigNm() != null && !candidate.getDesigNm().isBlank()
                    && existing.getDesigNm() != null
                    && existing.getDesigNm().trim().equalsIgnoreCase(candidate.getDesigNm().trim())) {
                return conflict("Already Exists: a designation with this name already exists.");
            }
            if (candidate.getDesigCd() != null && !candidate.getDesigCd().isBlank()
                    && existing.getDesigCd() != null
                    && existing.getDesigCd().trim().equalsIgnoreCase(candidate.getDesigCd().trim())) {
                return conflict("Already Exists: a designation with this code already exists.");
            }
        }
        return null;
    }

    private synchronized String nextDesignationCode() {
        long max = 0;
        for (DesignationMaster d : designationRepository.findAll()) {
            String code = d.getDesigCd();
            if (code == null) continue;
            var m = java.util.regex.Pattern.compile("(\\d+)$").matcher(code.trim());
            if (m.find()) {
                try { max = Math.max(max, Long.parseLong(m.group(1))); } catch (Exception ignored) {}
            }
        }
        return String.format("DESG-%03d", max + 1);
    }

    @PostMapping("/designations")
    public synchronized ResponseEntity<?> saveDesignation(@RequestBody DesignationMaster designation) {
        ResponseEntity<?> dup = duplicateError(designation, null);
        if (dup != null) return dup;
        // Server assigns the designation code authoritatively.
        designation.setDesigCd(nextDesignationCode());
        DesignationMaster saved = designationRepository.save(designation);
        masterDataService.evictDesignationCache();
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/designations/{id}")
    public ResponseEntity<?> updateDesignation(@PathVariable Integer id, @RequestBody DesignationMaster details) {
        DesignationMaster desig = designationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Designation not found"));
        ResponseEntity<?> dup = duplicateError(details, id);
        if (dup != null) return dup;
        // desigCd is immutable once issued; null-guard the rest.
        if (details.getDesigNm() != null) desig.setDesigNm(details.getDesigNm());
        if (details.getDesigDesc() != null) desig.setDesigDesc(details.getDesigDesc());
        DesignationMaster saved = designationRepository.save(desig);
        masterDataService.evictDesignationCache();
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/designations/{id}")
    public ResponseEntity<?> deleteDesignation(@PathVariable Integer id) {
        designationRepository.deleteById(id);
        masterDataService.evictDesignationCache();
        return ResponseEntity.ok().build();
    }
}
