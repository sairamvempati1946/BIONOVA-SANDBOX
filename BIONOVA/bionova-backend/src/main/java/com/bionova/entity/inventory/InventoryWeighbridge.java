package com.bionova.entity.inventory;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "inventory_weighbridge")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class InventoryWeighbridge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonAlias("slip_no")
    @Column(name = "slip_no", length = 50)
    private String slipNo;

    @JsonAlias("vehicle_no")
    @Column(name = "vehicle_no", length = 50)
    private String vehicleNo;

    @JsonAlias({"transporter", "transporter_name"})
    @Column(name = "transporter_name", length = 100)
    private String transporterName;

    @JsonAlias("driver_name")
    @Column(name = "driver_name", length = 100)
    private String driverName;

    @JsonAlias({"driverPhone", "driver_phone"})
    @Column(name = "driver_phone", length = 30)
    private String driverPhone;

    @Column(name = "supplier", length = 150)
    private String supplier;

    @JsonAlias({"warehouseZone", "warehouse_zone"})
    @Column(name = "warehouse_zone", length = 150)
    private String warehouseZone;

    @JsonAlias({"materialName", "material_type"})
    @Column(name = "material_type", length = 100)
    private String materialType;

    @JsonAlias({"grossWeightKg", "gross_weight"})
    @Column(name = "gross_weight")
    private Double grossWeight;

    @JsonAlias({"tareWeightKg", "tare_weight"})
    @Column(name = "tare_weight")
    private Double tareWeight;

    @JsonAlias({"netWeightKg", "net_weight"})
    @Column(name = "net_weight")
    private Double netWeight;

    @JsonAlias({"moisturePercent", "moisture_percent"})
    @Column(name = "moisture_percent")
    private Double moisturePercent;

    @Column(name = "uom", length = 20)
    private String uom;

    @JsonAlias("weighbridge_operator")
    @Column(name = "weighbridge_operator", length = 100)
    private String weighbridgeOperator;

    @JsonAlias({"inTime", "time_in"})
    @Column(name = "time_in", length = 30)
    private String timeIn;

    @JsonAlias({"outTime", "time_out"})
    @Column(name = "time_out", length = 30)
    private String timeOut;

    @JsonAlias({"date", "slip_date"})
    @Column(name = "slip_date", length = 30)
    private String date;

    @Column(name = "notes", length = 500)
    private String notes;

    @Column(name = "status", length = 50)
    private String status;

    @JsonAlias({"netDryWeightKg", "net_dry_weight"})
    @Column(name = "net_dry_weight")
    private Double netDryWeightKg;

    @JsonAlias("plant_location")
    @Column(name = "plant_location", length = 100)
    private String plantLocation;

    public void setPlantLocation(String plantLocation) {
        this.plantLocation = plantLocation;
    }

    public String getPlantLocation() {
        return this.plantLocation;
    }

    public void setFacility(String facility) {
        if (facility != null) this.plantLocation = facility;
    }

    public String getFacility() {
        return this.plantLocation;
    }
}

