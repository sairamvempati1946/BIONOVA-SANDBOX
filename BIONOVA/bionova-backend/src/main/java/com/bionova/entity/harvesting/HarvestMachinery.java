package com.bionova.entity.harvesting;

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
    private String id;

    @Column(name = "machine", length = 200)
    private String machine;

    @Column(name = "type", length = 150)
    private String type;

    @Column(name = "capacity", length = 100)
    private String capacity;

    @Column(name = "cutting_length", length = 150)
    private String cuttingLength;

    @Column(name = "fuel_consumption", length = 100)
    private String fuelConsumption;

    @Column(name = "active_location", length = 150)
    private String activeLocation;

    @Column(name = "operator", length = 150)
    private String operator;

    @Column(name = "maintenance_status", length = 150)
    private String maintenanceStatus;

    @Column(name = "plant_location", length = 150)
    private String plantLocation;
}
