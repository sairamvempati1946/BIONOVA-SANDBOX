package com.bionova.entity.inventory;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "inventory_piping")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class InventoryPiping {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonAlias("tag_no")
    @Column(name = "tag_no", length = 100)
    private String tagNo;

    @JsonProperty("sku")
    public void setSku(String sku) {
        if (sku != null) this.tagNo = sku;
    }
    @JsonProperty("sku")
    public String getSku() {
        return this.tagNo;
    }

    @JsonAlias("component_name")
    @Column(name = "component_name", nullable = false, length = 150)
    private String componentName;

    @JsonProperty("name")
    public void setName(String name) {
        if (name != null) this.componentName = name;
    }
    @JsonProperty("name")
    public String getName() {
        return this.componentName;
    }

    @JsonAlias("pnd_ref")
    @Column(name = "pnd_ref", length = 50)
    private String pndRef;

    @JsonAlias("line_size")
    @Column(name = "line_size", length = 50)
    private String lineSize;

    @JsonAlias("pressure_rating")
    @Column(name = "pressure_rating", length = 50)
    private String pressureRating;

    @JsonAlias("material_moc")
    @Column(name = "material_moc", length = 50)
    private String materialMoc;

    @JsonAlias({"end_connection", "endConnection"})
    @Column(name = "end_connection", length = 100)
    private String endConnection;

    @JsonAlias({"temp_rating", "tempRating", "operatingTemp"})
    @Column(name = "temp_rating", length = 100)
    private String tempRating;

    @JsonProperty("operatingTemp")
    public void setOperatingTemp(String operatingTemp) {
        if (operatingTemp != null) this.tempRating = operatingTemp;
    }

    @JsonProperty("operatingTemp")
    public String getOperatingTemp() {
        return this.tempRating;
    }

    @JsonAlias("stock_qty")
    @Column(name = "stock_qty")
    private Integer stockQty;

    @JsonProperty("currentStock")
    public void setCurrentStock(Integer stock) {
        if (stock != null) this.stockQty = stock;
    }
    @JsonProperty("currentStock")
    public Integer getCurrentStock() {
        return this.stockQty;
    }

    @JsonAlias("reorder_point")
    @Column(name = "reorder_point")
    private Integer reorderPoint;

    @Column(name = "supplier", length = 150)
    private String supplier;

    @JsonProperty("reorderThreshold")
    public void setReorderThreshold(Integer threshold) {
        if (threshold != null) this.reorderPoint = threshold;
    }
    @JsonProperty("reorderThreshold")
    public Integer getReorderThreshold() {
        return this.reorderPoint;
    }

    @JsonAlias("valve_type")
    @Column(name = "valve_type", length = 50)
    private String valveType;

    @JsonProperty("category")
    public void setCategory(String category) {
        if (category != null) this.valveType = category;
    }

    @JsonProperty("category")
    public String getCategory() {
        return this.valveType;
    }

    @JsonAlias("plant_location")
    @Column(name = "plant_location", length = 100)
    private String plantLocation;

    @JsonProperty("location")
    public void setLocation(String loc) {
        if (loc != null) this.plantLocation = loc;
    }

    @JsonProperty("location")
    public String getLocation() {
        return this.plantLocation;
    }

    @JsonProperty("material")
    public void setMaterial(String material) {
        if (material != null) this.materialMoc = material;
    }

    @JsonProperty("material")
    public String getMaterial() {
        return this.materialMoc != null ? this.materialMoc : "";
    }

    @JsonProperty("sizeRating")
    public void setSizeRating(String sizeRating) {
        if (sizeRating != null) this.pressureRating = sizeRating;
    }

    @JsonProperty("sizeRating")
    public String getSizeRating() {
        return this.pressureRating != null ? this.pressureRating : "";
    }

    @JsonProperty("pidLineRef")
    public void setPidLineRef(String pidLineRef) {
        if (pidLineRef != null) this.pndRef = pidLineRef;
    }

    @JsonProperty("pidLineRef")
    public String getPidLineRef() {
        return this.pndRef != null ? this.pndRef : "";
    }

    @JsonAlias("uom")
    @Column(name = "uom", length = 50)
    private String uom;

    @JsonProperty("uom")
    public void setUom(String uom) {
        this.uom = uom;
    }

    @JsonProperty("uom")
    public String getUom() {
        return this.uom != null ? this.uom : "Units";
    }

    @JsonAlias("unit_cost")
    @Column(name = "unit_cost")
    private Double unitCost;

    @JsonAlias("notes")
    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;
}
