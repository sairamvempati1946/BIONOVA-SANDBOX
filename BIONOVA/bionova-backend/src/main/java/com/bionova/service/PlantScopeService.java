package com.bionova.service;

import com.bionova.entity.Employee;
import com.bionova.entity.PlantMaster;
import com.bionova.repository.EmployeeRepository;
import com.bionova.repository.PlantRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PlantScopeService {

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private PlantRepository plantRepository;

    /**
     * Resolves the assigned plant name of the currently authenticated employee/admin.
     * Every user (including Admin) is strictly scoped to their assigned plant.
     * No separate global bypass for admin.
     */
    public String resolveUserPlantName() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equalsIgnoreCase(auth.getName())) {
            return null;
        }

        String email = auth.getName();
        if (email == null || email.isBlank()) {
            return null;
        }

        Optional<Employee> empOpt = employeeRepository.findByEmail(email);
        if (empOpt.isEmpty()) {
            return null;
        }

        Employee emp = empOpt.get();
        if (emp.getPltId() != null) {
            return plantRepository.findById(emp.getPltId().longValue())
                    .map(PlantMaster::getPltNm)
                    .orElse(null);
        }

        // If no explicit pltId assigned in employee table, fallback to first active plant from Plant Master
        List<PlantMaster> allPlants = plantRepository.findAll();
        if (!allPlants.isEmpty()) {
            return allPlants.get(0).getPltNm();
        }

        return null;
    }

    /**
     * Determine the effective target plant.
     * Always enforces the user's assigned plant (for both admin and employees).
     */
    public String getEffectivePlant(String queryParamPlant) {
        String userPlant = resolveUserPlantName();
        if (userPlant != null && !userPlant.isBlank()) {
            return userPlant;
        }
        if (queryParamPlant != null && !queryParamPlant.isBlank() && !"ALL".equalsIgnoreCase(queryParamPlant.trim())) {
            return queryParamPlant.trim();
        }
        return null;
    }

    /**
     * Checks if a record's plant/facility matches the target plant.
     * Robust matching: handles case-insensitivity, code prefixes (e.g., "HYD - Hyderabad East CBG" vs "Hyderabad East CBG").
     * Legacy records without a plant (null/blank) are retained so existing data is not hidden.
     */
    public boolean isPlantMatch(String recordPlant, String targetPlant) {
        if (targetPlant == null || targetPlant.isBlank() || "ALL".equalsIgnoreCase(targetPlant.trim())) {
            return true;
        }
        if (recordPlant == null || recordPlant.isBlank()) {
            return true; // Allow legacy records
        }

        String cleanRec = normalize(recordPlant);
        String cleanTgt = normalize(targetPlant);

        if (cleanRec.equalsIgnoreCase(cleanTgt)) return true;
        if (cleanRec.contains(cleanTgt) || cleanTgt.contains(cleanRec)) return true;

        // Try comparing core words
        String[] recWords = cleanRec.split("\\s+");
        String[] tgtWords = cleanTgt.split("\\s+");
        for (String rw : recWords) {
            if (rw.length() >= 4) {
                for (String tw : tgtWords) {
                    if (tw.length() >= 4 && rw.equalsIgnoreCase(tw)) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

    private String normalize(String str) {
        if (str == null) return "";
        return str.replaceAll("^(?i)(plt[-_]?\\d+|plant\\s*\\d+|[a-z]{2,4})\\s*[-:–]\\s*", "")
                .replaceAll("[^a-zA-Z0-9\\s]", " ")
                .trim()
                .toLowerCase();
    }
}
