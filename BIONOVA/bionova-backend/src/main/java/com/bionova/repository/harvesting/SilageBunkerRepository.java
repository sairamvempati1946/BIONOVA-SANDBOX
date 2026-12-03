package com.bionova.repository.harvesting;

import com.bionova.entity.harvesting.SilageBunker;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SilageBunkerRepository extends JpaRepository<SilageBunker, String> {
}
