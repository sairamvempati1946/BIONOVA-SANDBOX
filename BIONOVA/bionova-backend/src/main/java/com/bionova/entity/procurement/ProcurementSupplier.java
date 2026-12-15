package com.bionova.entity.procurement;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "procurement_suppliers")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class ProcurementSupplier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "supplier_code", length = 50)
    private String supplierCode;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "tier", length = 100)
    private String tier;

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "contact_person", length = 100)
    private String contactPerson;

    @Column(name = "phone", length = 50)
    private String phone;

    @Column(name = "email", length = 100)
    private String email;

    @Column(name = "plant_facility", length = 100)
    private String plantFacility;

    @Column(name = "gstin", length = 50)
    private String gstin;

    // Frontend historically sent/read "pan"; accept/store it as panNo and also
    // expose "pan" so the edit form prefills instead of wiping the PAN.
    @JsonAlias("pan")
    @Column(name = "pan_no", length = 50)
    private String panNo;

    @JsonProperty("pan")
    public String getPan() {
        return this.panNo;
    }

    @JsonProperty("pan")
    public void setPan(String pan) {
        if (pan != null) this.panNo = pan;
    }

    @JsonAlias("udyam_reg_no")
    @Column(name = "udyam_reg_no", length = 50)
    private String udyamRegNo;

    @JsonProperty("udyamRegistrationNumber")
    public void setUdyamRegistrationNumber(String udyam) {
        if (udyam != null) this.udyamRegNo = udyam;
    }

    @JsonProperty("udyamRegistrationNumber")
    public String getUdyamRegistrationNumber() {
        return this.udyamRegNo;
    }

    @Column(name = "msme_type", length = 50)
    private String msmeType;

    @Column(name = "rating")
    private Double rating;

    @Column(name = "active_pos_count")
    private Integer activePosCount;

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "payment_terms", length = 100)
    private String paymentTerms;

    @Column(name = "address", columnDefinition = "TEXT")
    private String address;
}
