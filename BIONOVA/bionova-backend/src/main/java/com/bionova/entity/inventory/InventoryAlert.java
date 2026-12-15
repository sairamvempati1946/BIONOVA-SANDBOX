package com.bionova.entity.inventory;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "inventory_alerts")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class InventoryAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonAlias("alert_type")
    @Column(name = "alert_type", length = 50)
    private String alertType;

    @JsonAlias("item_ref")
    @Column(name = "item_ref", length = 50)
    private String itemRef;

    @Column(name = "description", nullable = false, length = 255)
    private String description;

    @JsonAlias("plant_location")
    @Column(name = "plant_location", length = 100)
    private String plantLocation;

    @Column(name = "severity", length = 30)
    private String severity;

    @JsonAlias("expiry_days_remaining")
    @Column(name = "expiry_days_remaining")
    private Integer expiryDaysRemaining;

    @JsonAlias("action_taken")
    @Column(name = "action_taken", length = 100)
    private String actionTaken;

    @Column(name = "timestamp", length = 50)
    private String timestamp;

    @Column(name = "status", length = 50)
    private String status;

    @JsonAlias("batch_no")
    @Column(name = "batch_no", length = 100)
    private String batchNo;

    @JsonAlias("current_val")
    @Column(name = "current_val", length = 100)
    private String currentVal;

    @JsonAlias("threshold_val")
    @Column(name = "threshold_val", length = 100)
    private String thresholdVal;

    @JsonAlias("resolution_notes")
    @Column(name = "resolution_notes", columnDefinition = "TEXT")
    private String resolutionNotes;

    // Frontend sends the alert heading as "title"; map it onto description.
    @JsonProperty("title")
    public void setTitle(String title) {
        if (title != null) this.description = title;
    }

    @JsonProperty("title")
    public String getTitle() {
        return this.description;
    }
}

