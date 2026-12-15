package com.bionova.entity.harvesting;

import com.fasterxml.jackson.annotation.JsonAlias;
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
    @JsonAlias({"parcelCode", "parcel_code", "blockId", "block_id"})
    private String id;

    @Column(name = "name", length = 200)
    @JsonAlias({"blockName", "farmName", "farm_name"})
    private String name;

    @Column(name = "area_acres")
    @JsonAlias({"area_acres", "acreage"})
    private Double areaAcres;

    @Column(name = "variety", length = 150)
    @JsonAlias({"cropVariety", "crop_variety", "crop"})
    private String variety;

    @Column(name = "sowing_date", length = 50)
    @JsonAlias({"sowing_date"})
    private String sowingDate;

    @Column(name = "cutting_interval_days")
    @JsonAlias({"cutting_interval_days"})
    private Integer cuttingIntervalDays;

    @Column(name = "annual_yield_mt", length = 100)
    @JsonAlias({"annual_yield_mt", "annualYieldMt", "annualBiomassYield", "annualYield"})
    private String annualYieldMT;

    @Column(name = "fertigation_source", length = 200)
    @JsonAlias({"fertigation_source"})
    private String fertigationSource;

    @Column(name = "soil_health_ph")
    @JsonAlias({"soil_health_ph", "soilHealthPh", "soilPh"})
    private Double soilHealthPH;

    @Column(name = "farmer_contract", length = 200)
    @JsonAlias({"farmer_contract", "fpoContract", "fpo_contract", "farmerFpoContract"})
    private String farmerContract;

    @Column(name = "plant_location", length = 150)
    @JsonAlias({"plant_location", "plantName", "plant_name", "plant"})
    private String plantLocation;
}
