package com.bionova.entity.inventory;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "inventory_vendors")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class InventoryVendor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonAlias("vendor_code")
    @Column(name = "vendor_code", length = 50)
    private String vendorCode;

    @JsonProperty("code")
    public void setCode(String code) {
        if (code != null) this.vendorCode = code;
    }
    @JsonProperty("code")
    public String getCode() {
        return this.vendorCode;
    }

    @JsonAlias("vendor_name")
    @Column(name = "vendor_name", nullable = false, length = 150)
    private String vendorName;

    @JsonProperty("name")
    public void setName(String name) {
        if (name != null) this.vendorName = name;
    }
    @JsonProperty("name")
    public String getName() {
        return this.vendorName;
    }

    @Column(name = "tier", length = 100)
    private String tier;

    @Column(name = "category", length = 100)
    private String category;

    @JsonAlias("plant_location")
    @Column(name = "plant_location", length = 100)
    private String plantLocation;

    @JsonAlias("contact_person")
    @Column(name = "contact_person", length = 100)
    private String contactPerson;

    @Column(name = "phone", length = 50)
    private String phone;

    @Column(name = "email", length = 100)
    private String email;

    @Column(name = "gstin", length = 30)
    private String gstin;

    @JsonAlias({"panNo", "pan_no"})
    @Column(name = "pan", length = 30)
    private String pan;

    @JsonProperty("panNo")
    public String getPanNo() {
        return this.pan;
    }

    @JsonAlias("udyam_reg_no")
    @Column(name = "udyam_reg_no", length = 50)
    private String udyamRegNo;

    @JsonAlias("sla_status")
    @Column(name = "sla_status", length = 50)
    private String slaStatus;

    @JsonAlias("sla_response_hours")
    @Column(name = "sla_response_hours")
    private Integer slaResponseHours;

    @JsonAlias("msme_status")
    @Column(name = "msme_status", length = 100)
    private String msmeStatus;

    @Column(name = "rating")
    private Double rating;
}
