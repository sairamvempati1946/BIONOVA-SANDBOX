package com.bionova.repository.dispatchlogistics;

import com.bionova.entity.dispatchlogistics.RouteCorridor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RouteCorridorRepository extends JpaRepository<RouteCorridor, Long> {
    boolean existsByCorridorNameIgnoreCase(String corridorName);
    boolean existsByCorridorNameIgnoreCaseAndIdNot(String corridorName, Long id);
}
