package com.bionova.entity.harvesting;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "harvest_machinery_fleet")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class HarvestMachinery {

    @Id
    @Column(name = "id", length = 50)
    @JsonAlias({"unitCode", "unit_code", "unitId", "unit_id"})
    private String id;

    @Column(name = "machine", length = 200)
    @JsonAlias({"name", "machineName", "machine_name"})
    private String machine;

    @Column(name = "type", length = 150)
    @JsonAlias({"machineType", "machine_type"})
    private String type;

    @Column(name = "capacity", length = 100)
    @JsonAlias({"harvestingCapacity", "harvesting_capacity"})
    private String capacity;

    @Column(name = "cutting_length", length = 150)
    @JsonAlias({"cutting_length", "chopLength", "chop_length"})
    private String cuttingLength;

    @Column(name = "fuel_consumption", length = 100)
    @JsonAlias({"fuel_consumption"})
    private String fuelConsumption;

    @Column(name = "active_location", length = 150)
    @JsonAlias({"active_location", "currentLocation", "current_location", "location"})
    private String activeLocation;

    @Column(name = "operator", length = 150)
    @JsonAlias({"operatorName", "operator_name", "assignedOperator"})
    private String operator;

    @Column(name = "maintenance_status", length = 150)
    @JsonAlias({"maintenance_status", "status"})
    private String maintenanceStatus;

    @Column(name = "plant_location", length = 150)
    @JsonAlias({"plant_location", "plantName", "plant_name", "plant"})
    private String plantLocation;
}
