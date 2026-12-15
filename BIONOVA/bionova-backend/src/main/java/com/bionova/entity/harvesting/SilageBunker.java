package com.bionova.entity.harvesting;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "silage_bunkers")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class SilageBunker {

    @Id
    @Column(name = "id", length = 50)
    @JsonAlias({"bunkerCode", "bunker_code", "bunkerId", "bunker_id"})
    private String id;

    @Column(name = "name", length = 200)
    @JsonAlias({"bunkerName", "bunker_name"})
    private String name;

    @Column(name = "capacity_mt")
    @JsonAlias({"capacity_mt", "totalCapacityMt", "total_capacity_mt"})
    private Double capacityMT;

    @Column(name = "current_stock_mt")
    @JsonAlias({"current_stock_mt", "currentStockMt"})
    private Double currentStockMT;

    @Column(name = "filling_percent")
    @JsonAlias({"filling_percent"})
    private Integer fillingPercent;

    @Column(name = "ensiling_type", length = 200)
    @JsonAlias({"ensiling_type", "preservationMethod", "preservation_method", "ensilingMethod"})
    private String ensilingType;

    @Column(name = "temperature_c")
    @JsonAlias({"temperature_c", "coreTempC", "core_temp_c", "coreTemp"})
    private Double temperatureC;

    @Column(name = "retention_days", length = 150)
    @JsonAlias({"retention_days", "retentionWindow", "retention_window", "securityWindow"})
    private String retentionDays;

    @Column(name = "feedstock_type", length = 200)
    @JsonAlias({"feedstock_type", "feedstock"})
    private String feedstockType;

    @Column(name = "plant_location", length = 150)
    @JsonAlias({"plant_location", "plantName", "plant_name", "plant"})
    private String plantLocation;
}
