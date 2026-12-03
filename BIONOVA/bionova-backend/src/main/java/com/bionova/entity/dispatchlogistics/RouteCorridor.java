package com.bionova.entity.dispatchlogistics;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "route_corridors")
@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class RouteCorridor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "corridor_name", length = 150)
    private String corridorName;

    @Column(name = "corridor_category", length = 100)
    private String corridorCategory;

    @Column(name = "badge_color", length = 50)
    private String badgeColor;

    @Column(name = "origin", length = 150)
    private String origin;

    @Column(name = "destination", length = 150)
    private String destination;

    @Column(name = "distance_km")
    private Double distanceKm;

    @Column(name = "est_transit_time", length = 50)
    private String estTransitTime;

    @Column(name = "highway_route", length = 150)
    private String highwayRoute;

    @Column(name = "assigned_vehicle", length = 100)
    private String assignedVehicle;

    @Column(name = "driver_name", length = 150)
    private String driverName;

    @Column(name = "speed_kmh")
    private Double speedKmh;

    @Column(name = "eta_remaining", length = 100)
    private String etaRemaining;

    @Column(name = "transit_progress_percent")
    private Integer transitProgressPercent;

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "plant_location", length = 150)
    private String plantLocation;
}
