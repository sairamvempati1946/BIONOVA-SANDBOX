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

    // Fields edited in the Vendor form that previously had no column, so
    // their values were dropped on save and reset to fabricated defaults
    // on reload. Additive columns only — existing columns unchanged.
    @JsonAlias("payment_terms")
    @Column(name = "payment_terms", length = 100)
    private String paymentTerms;

    @JsonAlias("credit_limit")
    @Column(name = "credit_limit")
    private Double creditLimit;

    @JsonAlias("contract_value")
    @Column(name = "contract_value", length = 50)
    private String contractValue;

    @JsonAlias("on_time_delivery_rate")
    @Column(name = "on_time_delivery_rate")
    private Double onTimeDeliveryRate;

    @JsonAlias("quality_acceptance_rate")
    @Column(name = "quality_acceptance_rate")
    private Double qualityAcceptanceRate;

    @JsonAlias("performance_grade")
    @Column(name = "performance_grade", length = 100)
    private String performanceGrade;

    @Column(name = "address", length = 255)
    private String address;

    @JsonAlias("active_contract_ref")
    @Column(name = "active_contract_ref", length = 100)
    private String activeContractRef;

    @JsonAlias("contract_start_date")
    @Column(name = "contract_start_date", length = 20)
    private String contractStartDate;

    @JsonAlias("contract_end_date")
    @Column(name = "contract_end_date", length = 20)
    private String contractEndDate;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;
}
