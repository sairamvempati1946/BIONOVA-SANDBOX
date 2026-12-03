package com.bionova.entity.harvesting;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "plantation_parcels")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class PlantationParcel {

    @Id
    @Column(name = "id", length = 50)
    private String id;

    @Column(name = "name", length = 200)
    private String name;

    @Column(name = "area_acres")
    private Double areaAcres;

    @Column(name = "variety", length = 150)
    private String variety;

    @Column(name = "sowing_date", length = 50)
    private String sowingDate;

    @Column(name = "cutting_interval_days")
    private Integer cuttingIntervalDays;

    @Column(name = "annual_yield_mt", length = 100)
    private String annualYieldMT;

    @Column(name = "fertigation_source", length = 200)
    private String fertigationSource;

    @Column(name = "soil_health_ph")
    private Double soilHealthPH;

    @Column(name = "farmer_contract", length = 200)
    private String farmerContract;

    @Column(name = "plant_location", length = 150)
    private String plantLocation;
}
