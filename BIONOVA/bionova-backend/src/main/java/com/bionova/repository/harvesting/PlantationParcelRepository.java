package com.bionova.repository.harvesting;

import com.bionova.entity.harvesting.PlantationParcel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PlantationParcelRepository extends JpaRepository<PlantationParcel, String> {
}
