package com.bionova.repository.executive;

import com.bionova.entity.executive.ExecutiveProjectPipeline;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExecutiveProjectPipelineRepository extends JpaRepository<ExecutiveProjectPipeline, Long> {
    boolean existsByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
    boolean existsByProjectCodeIgnoreCase(String projectCode);
    boolean existsByProjectCodeIgnoreCaseAndIdNot(String projectCode, Long id);
}
