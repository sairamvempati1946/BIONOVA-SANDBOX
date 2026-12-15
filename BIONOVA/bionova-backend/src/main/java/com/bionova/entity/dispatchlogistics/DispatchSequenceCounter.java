package com.bionova.entity.dispatchlogistics;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * Monotonic high-water counters for trip numbers and weighbridge slip
 * numbers. Unlike COUNT(*)+1 or MAX(existing)+1 derived from live rows,
 * this counter only ever increases, so deleting a record never causes its
 * number to be reused (BN-QA-222).
 */
@Entity
@Table(name = "dispatch_sequence_counter")
@Getter
@Setter
public class DispatchSequenceCounter {

    @Id
    private Long id;

    @Column(name = "trip_seq", nullable = false)
    private Long tripSeq = 0L;

    @Column(name = "slip_seq", nullable = false)
    private Long slipSeq = 0L;
}
