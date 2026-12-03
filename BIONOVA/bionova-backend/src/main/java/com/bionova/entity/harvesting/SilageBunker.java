package com.bionova.entity.harvesting;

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
    private String id;

    @Column(name = "name", length = 200)
    private String name;

    @Column(name = "capacity_mt")
    private Double capacityMT;

    @Column(name = "current_stock_mt")
    private Double currentStockMT;

    @Column(name = "filling_percent")
    private Integer fillingPercent;

    @Column(name = "ensiling_type", length = 200)
    private String ensilingType;

    @Column(name = "temperature_c")
    private Double temperatureC;

    @Column(name = "retention_days", length = 150)
    private String retentionDays;

    @Column(name = "feedstock_type", length = 200)
    private String feedstockType;

    @Column(name = "plant_location", length = 150)
    private String plantLocation;
}
