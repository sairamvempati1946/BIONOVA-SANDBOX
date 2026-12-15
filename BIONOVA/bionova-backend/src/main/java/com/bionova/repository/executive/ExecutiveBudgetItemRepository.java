package com.bionova.repository.executive;

import com.bionova.entity.executive.ExecutiveBudgetItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExecutiveBudgetItemRepository extends JpaRepository<ExecutiveBudgetItem, Long> {
    boolean existsByNameIgnoreCaseAndPlantIgnoreCase(String name, String plant);
    boolean existsByNameIgnoreCaseAndPlantIgnoreCaseAndIdNot(String name, String plant, Long id);
    boolean existsByCostCenterCodeIgnoreCase(String costCenterCode);
    boolean existsByCostCenterCodeIgnoreCaseAndIdNot(String costCenterCode, Long id);
}
