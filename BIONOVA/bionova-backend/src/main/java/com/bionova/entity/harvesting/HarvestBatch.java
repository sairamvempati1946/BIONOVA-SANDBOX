package com.bionova.entity.harvesting;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "harvest_batches")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class HarvestBatch {

    @Id
    @Column(name = "id", length = 50)
    @JsonAlias({"batchCode", "batch_code"})
    private String id;

    @Column(name = "parcel_id", length = 50)
    @JsonAlias({"parcel_id", "parcelCode", "parcel_code"})
    private String parcelId;

    @Column(name = "farm_name", length = 150)
    @JsonAlias({"farm_name"})
    private String farmName;

    @Column(name = "crop", length = 100)
    @JsonAlias({"cropVariety", "crop_variety"})
    private String crop;

    @Column(name = "acreage", length = 50)
    private String acreage;

    @Column(name = "cut_number", length = 50)
    @JsonAlias({"cut_number", "cutCycle", "cut_cycle"})
    private String cutNumber;

    @Column(name = "planned_harvest_date", length = 50)
    @JsonAlias({"planned_harvest_date", "harvestDate", "harvest_date"})
    private String plannedHarvestDate;

    @Column(name = "estimated_yield_mt")
    @JsonAlias({"estimated_yield_mt", "estimatedYieldMt", "estYield"})
    private Double estimatedYieldMT;

    @Column(name = "actual_harvested_mt")
    @JsonAlias({"actual_harvested_mt", "actualYieldMt", "actualYield"})
    private Double actualHarvestedMT;

    @Column(name = "moisture_percent")
    @JsonAlias({"moisture_percent", "cutMoisturePct", "cut_moisture_pct", "moisture"})
    private Double moisturePercent;

    @Column(name = "target_moisture", length = 50)
    @JsonAlias({"target_moisture", "targetMoistureRange", "target_moisture_range"})
    private String targetMoisture;

    @Column(name = "assigned_fleet", length = 150)
    @JsonAlias({"assigned_fleet"})
    private String assignedFleet;

    @Column(name = "silage_bunker", length = 150)
    @JsonAlias({"silage_bunker", "destinationBunker", "destination_bunker"})
    private String silageBunker;

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "supervisor", length = 150)
    private String supervisor;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "plant_location", length = 150)
    @JsonAlias({"plant_location", "plantName", "plant_name", "plant"})
    private String plantLocation;
}
