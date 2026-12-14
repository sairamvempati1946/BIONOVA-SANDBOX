package com.bionova.service;

import com.bionova.entity.Employee;
import com.bionova.entity.PlantMaster;
import com.bionova.repository.EmployeeRepository;
import com.bionova.repository.PlantRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.Optional;
import java.util.Set;

@Service
public class PlantScopeService {

    private enum ScopeType { PLANT, COMPANY, REQUESTED_PLANT, UNRESTRICTED, NONE }

    public static final class Scope {
        private final ScopeType type;
        private final Set<String> plants;

        private Scope(ScopeType type, Set<String> plants) {
            this.type = type;
            this.plants = plants;
        }
    }

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private PlantRepository plantRepository;

    /** Resolves the currently assigned plant, without a first-plant fallback. */
    public String resolveUserPlantName() {
        Employee employee = getCurrentEmployee().orElse(null);
        if (employee == null || employee.getPltId() == null) return null;
        return plantRepository.findById(employee.getPltId().longValue())
                .map(PlantMaster::getPltNm)
                .orElse(null);
    }

    /**
     * Resolves a read scope. Plant employees are restricted to their assigned
     * plant. Company employees can see every plant linked to their coy_id.
     */
    public Scope resolveScope(String requestedPlant) {
        String requested = cleanRequestedPlant(requestedPlant);
        Employee employee = getCurrentEmployee().orElse(null);

        if (employee != null && employee.getPltId() != null) {
            String assignedPlant = plantRepository.findById(employee.getPltId().longValue())
                    .map(PlantMaster::getPltNm)
                    .orElse(null);
            if (assignedPlant == null || assignedPlant.isBlank()) return new Scope(ScopeType.NONE, Set.of());
            return new Scope(ScopeType.PLANT, Set.of(assignedPlant));
        }

        if (employee != null && employee.getCoyId() != null) {
            Set<String> companyPlants = new LinkedHashSet<>();
            plantRepository.findByCoyId(employee.getCoyId().longValue()).stream()
                    .map(PlantMaster::getPltNm)
                    .filter(name -> name != null && !name.isBlank())
                    .forEach(companyPlants::add);

            if (requested != null) {
                if (companyPlants.isEmpty()) return new Scope(ScopeType.REQUESTED_PLANT, Set.of(requested));
                String selectedPlant = companyPlants.stream()
                        .filter(name -> namesMatch(name, requested))
                        .findFirst()
                        .orElse(null);
                return selectedPlant == null
                        ? new Scope(ScopeType.NONE, Set.of())
                        : new Scope(ScopeType.COMPANY, Set.of(selectedPlant));
            }
            return new Scope(ScopeType.COMPANY, companyPlants);
        }

        return requested == null
                ? new Scope(ScopeType.UNRESTRICTED, Set.of())
                : new Scope(ScopeType.REQUESTED_PLANT, Set.of(requested));
    }

    /** Whether a resolved scope needs a list-filter pass. */
    public boolean requiresFiltering(Scope scope) {
        return scope != null && scope.type != ScopeType.UNRESTRICTED;
    }

    public boolean isCompanyScope(Scope scope) {
        return scope != null && scope.type == ScopeType.COMPANY;
    }

    public String describeScope(Scope scope) {
        if (scope == null || scope.type == ScopeType.UNRESTRICTED) return "All Plants";
        if (scope.type == ScopeType.NONE) return "No Assigned Plants";
        if (scope.type == ScopeType.COMPANY) {
            return scope.plants.isEmpty() ? "Company-wide" : "All Company Plants";
        }
        return scope.plants.stream().findFirst().orElse("No Assigned Plants");
    }

    public boolean isPlantMatch(String recordPlant, Scope scope) {
        return isPlantMatch(recordPlant, null, scope);
    }

    public boolean isAnyPlantMatch(Scope scope, String... recordPlants) {
        if (scope == null || scope.type == ScopeType.UNRESTRICTED) return true;
        if (scope.type == ScopeType.NONE) return false;
        if (scope.type == ScopeType.COMPANY && scope.plants.isEmpty()) return true;

        boolean hasLocation = false;
        if (recordPlants != null) {
            for (String recordPlant : recordPlants) {
                if (isBlank(recordPlant)) continue;
                hasLocation = true;
                if (matchesAny(recordPlant, scope.plants)) return true;
            }
        }
        return !hasLocation && scope.type == ScopeType.COMPANY;
    }

    /** Match either the record's primary location or an alternate plant field. */
    public boolean isPlantMatch(String recordPlant, String alternatePlant, Scope scope) {
        if (scope == null || scope.type == ScopeType.UNRESTRICTED) return true;
        if (scope.type == ScopeType.NONE) return false;

        boolean plantEmployee = scope.type == ScopeType.PLANT;
        boolean companyWithoutMappedPlants = scope.type == ScopeType.COMPANY && scope.plants.isEmpty();
        if (isBlank(recordPlant) && isBlank(alternatePlant)) {
            // Blank locations represent company-wide legacy records. They are
            // visible to company users, but never to a plant-assigned employee.
            return !plantEmployee && scope.type != ScopeType.REQUESTED_PLANT;
        }

        if (companyWithoutMappedPlants) return true;
        return matchesAny(recordPlant, scope.plants) || matchesAny(alternatePlant, scope.plants);
    }

    /** Backward-compatible single-plant helper for non-list callers. */
    public String getEffectivePlant(String queryParamPlant) {
        Scope scope = resolveScope(queryParamPlant);
        if (scope.type == ScopeType.PLANT || scope.type == ScopeType.REQUESTED_PLANT) {
            return scope.plants.stream().findFirst().orElse(null);
        }
        return null;
    }

    /** Existing fuzzy matcher retained for callers that still pass a single plant. */
    public boolean isPlantMatch(String recordPlant, String targetPlant) {
        if (targetPlant == null || targetPlant.isBlank() || "ALL".equalsIgnoreCase(targetPlant.trim())) return true;
        if (isBlank(recordPlant)) return true;
        return namesMatch(recordPlant, targetPlant);
    }

    private Optional<Employee> getCurrentEmployee() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getName() == null ||
                auth.getName().isBlank() || "anonymousUser".equalsIgnoreCase(auth.getName())) {
            return Optional.empty();
        }
        return employeeRepository.findByEmail(auth.getName());
    }

    private String cleanRequestedPlant(String plant) {
        if (plant == null || plant.isBlank() || "ALL".equalsIgnoreCase(plant.trim())) return null;
        return plant.trim();
    }

    private boolean matchesAny(String value, Set<String> plants) {
        return !isBlank(value) && plants.stream().anyMatch(plant -> namesMatch(value, plant));
    }

    private boolean namesMatch(String recordPlant, String targetPlant) {
        if (isBlank(recordPlant) || isBlank(targetPlant)) return false;
        String cleanRec = normalize(recordPlant);
        String cleanTgt = normalize(targetPlant);
        if (cleanRec.equalsIgnoreCase(cleanTgt)) return true;
        if (cleanRec.contains(cleanTgt) || cleanTgt.contains(cleanRec)) return true;

        String[] recWords = cleanRec.split("\\s+");
        String[] tgtWords = cleanTgt.split("\\s+");
        for (String rw : recWords) {
            if (rw.length() >= 4) {
                for (String tw : tgtWords) {
                    if (tw.length() >= 4 && rw.equalsIgnoreCase(tw)) return true;
                }
            }
        }
        return false;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private String normalize(String str) {
        if (str == null) return "";
        return str.replaceAll("^(?i)(plt[-_]?\\d+|plant\\s*\\d+|[a-z]{2,4})\\s*[-:–]\\s*", "")
                .replaceAll("[^a-zA-Z0-9\\s]", " ")
                .trim()
                .toLowerCase();
    }
}
