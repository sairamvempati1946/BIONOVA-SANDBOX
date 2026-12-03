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

    @JsonAlias("transporter_name")
    @Column(name = "transporter_name", length = 100)
    private String transporterName;

    @JsonAlias("driver_name")
    @Column(name = "driver_name", length = 100)
    private String driverName;

    @JsonAlias("material_type")
    @Column(name = "material_type", length = 100)
    private String materialType;

    @JsonAlias("gross_weight")
    @Column(name = "gross_weight")
    private Double grossWeight;

    @JsonAlias("tare_weight")
    @Column(name = "tare_weight")
    private Double tareWeight;

    @JsonAlias("net_weight")
    @Column(name = "net_weight")
    private Double netWeight;

    @Column(name = "uom", length = 20)
    private String uom;

    @JsonAlias("weighbridge_operator")
    @Column(name = "weighbridge_operator", length = 100)
    private String weighbridgeOperator;

    @JsonAlias("time_in")
    @Column(name = "time_in", length = 30)
    private String timeIn;

    @JsonAlias("time_out")
    @Column(name = "time_out", length = 30)
    private String timeOut;

    @Column(name = "status", length = 50)
    private String status;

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

