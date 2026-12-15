package com.bionova.entity.inventory;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "inventory_items")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class InventoryItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sku", length = 100)
    private String sku;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "category", length = 50)
    private String category;

    @JsonAlias("batch_no")
    @Column(name = "batch_no", length = 50)
    private String batchNo;

    @JsonAlias("current_stock")
    @Column(name = "current_stock")
    private Double currentStock;

    @JsonAlias("reorder_threshold")
    @Column(name = "reorder_threshold")
    private Double reorderThreshold;

    @Column(name = "uom", length = 20)
    private String uom;

    @JsonAlias("plant_location")
    @Column(name = "plant_location", length = 100)
    private String plantLocation;

    @JsonAlias("unit_cost")
    @Column(name = "unit_cost")
    private Double unitCost;

    @JsonAlias("expiry_date")
    @Column(name = "expiry_date", length = 30)
    private String expiryDate;

    @Column(name = "status", length = 30)
    private String status;

    @Column(name = "remarks", length = 255)
    private String remarks;

    @JsonProperty("notes")
    public void setNotes(String notes) {
        if (notes != null) this.remarks = notes;
    }

    @JsonProperty("notes")
    public String getNotes() {
        return this.remarks;
    }

    @Column(name = "supplier", length = 150)
    private String supplier;

    @JsonProperty("supplier")
    public void setSupplier(String supplier) {
        this.supplier = supplier;
    }

    @JsonProperty("supplier")
    public String getSupplier() {
        return this.supplier;
    }
}

