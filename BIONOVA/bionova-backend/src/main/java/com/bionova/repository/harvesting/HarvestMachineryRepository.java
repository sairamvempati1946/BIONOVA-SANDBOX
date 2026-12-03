package com.bionova.repository.harvesting;

import com.bionova.entity.harvesting.HarvestMachinery;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface HarvestMachineryRepository extends JpaRepository<HarvestMachinery, String> {
}
