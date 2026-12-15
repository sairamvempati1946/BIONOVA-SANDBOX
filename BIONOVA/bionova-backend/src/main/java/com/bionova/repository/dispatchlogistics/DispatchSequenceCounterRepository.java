package com.bionova.repository.dispatchlogistics;

import com.bionova.entity.dispatchlogistics.DispatchSequenceCounter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DispatchSequenceCounterRepository extends JpaRepository<DispatchSequenceCounter, Long> {
}
