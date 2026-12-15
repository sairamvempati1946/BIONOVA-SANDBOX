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

    // Shared monotonic counters for other modules' business codes
    // (asset/schedule/incident/service-log/DPR sequences all reuse this
    // single-row high-water counter so codes are never reused after delete).
    @Column(name = "asset_seq")
    private Long assetSeq = 0L;

    @Column(name = "schedule_seq")
    private Long scheduleSeq = 0L;

    @Column(name = "incident_seq")
    private Long incidentSeq = 0L;

    @Column(name = "cost_seq")
    private Long costSeq = 0L;

    @Column(name = "dpr_seq")
    private Long dprSeq = 0L;
}
