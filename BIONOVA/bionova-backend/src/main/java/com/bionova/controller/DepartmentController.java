package com.bionova.controller;

import com.bionova.entity.DepartmentMaster;
import com.bionova.repository.DepartmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class DepartmentController {

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private com.bionova.service.MasterDataService masterDataService;

    @GetMapping("/departments")
    public List<DepartmentMaster> getDepartments() {
        return masterDataService.getAllDepartments();
    }

    @PostMapping("/departments")
    public ResponseEntity<?> saveDepartment(@RequestBody DepartmentMaster department) {
        if (department.getDeptNm() == null || department.getDeptNm().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Department name is required."));
        }
        if (department.getDeptNm().trim().matches(".*[^a-zA-Z0-9\\s].*")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Special characters are not allowed in Department Name."));
        }
        if (!department.getDeptNm().trim().matches(".*[a-zA-Z].*")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Department name must contain at least one letter."));
        }
        if (departmentRepository.existsByDeptNmIgnoreCase(department.getDeptNm().trim())) {
            return ResponseEntity.status(409).body(Map.of("message", "Already Exists: Department name already exists."));
        }
        // Server assigns the department code authoritatively (DB max sequence).
        long maxSeq = 0;
        for (DepartmentMaster d : departmentRepository.findAll()) {
            String code = d.getDeptCode();
            if (code == null) continue;
            var m = java.util.regex.Pattern.compile("(\\d+)$").matcher(code.trim());
            if (m.find()) {
                try { maxSeq = Math.max(maxSeq, Long.parseLong(m.group(1))); } catch (Exception ignored) {}
            }
        }
        department.setDeptCode(String.format("DEPT-%03d", maxSeq + 1));
        DepartmentMaster saved = departmentRepository.save(department);
        masterDataService.evictDepartmentCache();
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/departments/{id}")
    public ResponseEntity<?> updateDepartment(@PathVariable Long id, @RequestBody DepartmentMaster details) {
        DepartmentMaster dept = departmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Department not found"));
        if (details.getDeptNm() != null && !details.getDeptNm().trim().isEmpty()) {
            if (details.getDeptNm().trim().matches(".*[^a-zA-Z0-9\\s].*")) {
                return ResponseEntity.badRequest().body(Map.of("message", "Special characters are not allowed in Department Name."));
            }
            if (!details.getDeptNm().trim().matches(".*[a-zA-Z].*")) {
                return ResponseEntity.badRequest().body(Map.of("message", "Department name must contain at least one letter."));
            }
            if (departmentRepository.existsByDeptNmIgnoreCaseAndDeptIdNot(details.getDeptNm().trim(), id)) {
                return ResponseEntity.status(409).body(Map.of("message", "Already Exists: Department name already exists."));
            }
        }
        // deptCode is immutable once issued.
        dept.setDeptNm(details.getDeptNm() != null ? details.getDeptNm().trim() : dept.getDeptNm());
        if (details.getDescr() != null) dept.setDescr(details.getDescr());
        if (details.getSts() != null) dept.setSts(details.getSts());
        DepartmentMaster saved = departmentRepository.save(dept);
        masterDataService.evictDepartmentCache();
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/departments/{id}")
    public ResponseEntity<?> deleteDepartment(@PathVariable Long id) {
        departmentRepository.deleteById(id);
        masterDataService.evictDepartmentCache();
        return ResponseEntity.ok().build();
    }
}