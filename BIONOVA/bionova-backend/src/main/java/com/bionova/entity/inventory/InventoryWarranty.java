package com.bionova.entity.inventory;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "inventory_warranty")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class InventoryWarranty {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonAlias("tag_code")
    @Column(name = "tag_code", length = 50)
    private String tagCode;

    @JsonProperty("machineTag")
    public void setMachineTag(String tag) {
        if (tag != null) this.tagCode = tag;
    }
    @JsonProperty("machineTag")
    public String getMachineTag() {
        return this.tagCode;
    }

    @JsonAlias("equipment_name")
    @Column(name = "equipment_name", nullable = false, length = 150)
    private String equipmentName;

    @JsonProperty("name")
    public void setName(String name) {
        if (name != null) this.equipmentName = name;
    }
    @JsonProperty("name")
    public String getName() {
        return this.equipmentName;
    }

    @JsonAlias("oem_vendor")
    @Column(name = "oem_vendor", length = 100)
    private String oemVendor;

    @JsonAlias("plant_location")
    @Column(name = "plant_location", length = 100)
    private String plantLocation;

    @JsonAlias("commissioning_date")
    @Column(name = "commissioning_date", length = 30)
    private String commissioningDate;

    @JsonAlias("warranty_expires_on")
    @Column(name = "warranty_expires_on", length = 30)
    private String warrantyExpiresOn;

    @JsonProperty("warrantyEndDate")
    public void setWarrantyEndDate(String date) {
        if (date != null) this.warrantyExpiresOn = date;
    }
    @JsonProperty("warrantyEndDate")
    public String getWarrantyEndDate() {
        return this.warrantyExpiresOn;
    }

    @JsonAlias("amc_active")
    @Column(name = "amc_active")
    private Boolean amcActive;

    @JsonAlias("amc_vendor")
    @Column(name = "amc_vendor", length = 100)
    private String amcVendor;

    @JsonAlias("claim_history")
    @Column(name = "claim_history", length = 255)
    private String claimHistory;

    @Column(name = "status", length = 50)
    private String status;
}
