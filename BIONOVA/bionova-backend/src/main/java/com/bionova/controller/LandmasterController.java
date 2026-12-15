package com.bionova.controller;

import com.bionova.entity.Landmaster;
import com.bionova.repository.LandmasterRepository;
import com.bionova.repository.PlantRepository;
import com.bionova.repository.StateRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class LandmasterController {

    @Autowired
    private LandmasterRepository landmasterRepository;

    @Autowired
    private StateRepository stateRepository;

    @Autowired
    private PlantRepository plantRepository;

    @GetMapping("/lands")
    public List<Landmaster> getLandmasters() {
        return landmasterRepository.findAll();
    }

    @PostMapping("/lands")
    public synchronized ResponseEntity<?> saveLandmaster(@RequestBody Landmaster land) {

        // Server assigns the land code authoritatively (DB max sequence).
        long maxSeq = 0;
        for (Landmaster l : landmasterRepository.findAll()) {
            String code = l.getLandCd();
            if (code == null) continue;
            var m = java.util.regex.Pattern.compile("(\\d+)$").matcher(code.trim());
            if (m.find()) {
                try { maxSeq = Math.max(maxSeq, Long.parseLong(m.group(1))); } catch (Exception ignored) {}
            }
        }
        land.setLandCd(String.format("LND-%03d", maxSeq + 1));

        // Plant Validation
        if (land.getPltId() != null &&
                !plantRepository.existsById(land.getPltId())) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid Plant."));
        }

        // State Validation
        if (land.getStId() != null) {

            stateRepository.findById(land.getStId())
                    .ifPresent(state -> land.setZnNm(state.getZnNm()));
        }

        if (land.getZnNm() == null || land.getZnNm().trim().isEmpty()) {
            land.setZnNm("SOUTH");
        }

        // Lease Date Validation
        if (land.getLeaseDt() != null &&
                land.getLeaseEndDt() != null &&
                land.getLeaseEndDt().isBefore(land.getLeaseDt())) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Lease End Date cannot be before Lease Start Date."));
        }

        Landmaster saved = landmasterRepository.save(land);

        return ResponseEntity.ok(saved);
    }

    @PutMapping("/lands/{id}")
    public ResponseEntity<?> updateLand(
            @PathVariable Long id,
            @RequestBody Landmaster details) {

        Landmaster land = landmasterRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Land not found"));

        // landCd is immutable once issued (no duplicate check needed).

        // Plant Validation
        if (details.getPltId() != null &&
                !plantRepository.existsById(details.getPltId())) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Invalid Plant."));
        }

        // landCd immutable.
        if (details.getPltId() != null) land.setPltId(details.getPltId());
        if (details.getSurveyNo() != null) land.setSurveyNo(details.getSurveyNo());
        if (details.getLandOwners() != null) land.setLandOwners(details.getLandOwners());
        if (details.getMobNum() != null) land.setMobNum(details.getMobNum());
        if (details.getLandSize() != null) land.setLandSize(details.getLandSize());
        if (details.getAllotedFor() != null) land.setAllotedFor(details.getAllotedFor());
        if (details.getOwnershipType() != null) land.setOwnershipType(details.getOwnershipType());

        if (details.getLeaseDt() != null) land.setLeaseDt(details.getLeaseDt());
        if (details.getLeaseEndDt() != null) land.setLeaseEndDt(details.getLeaseEndDt());

        if (details.getVlg() != null) land.setVlg(details.getVlg());
        if (details.getMdl() != null) land.setMdl(details.getMdl());
        if (details.getDist() != null) land.setDist(details.getDist());

        if (details.getStId() != null) land.setStId(details.getStId());

        if (details.getStId() != null) {

            stateRepository.findById(details.getStId())
                    .ifPresent(state ->
                            land.setZnNm(state.getZnNm()));

        }

        if (land.getZnNm() == null || land.getZnNm().trim().isEmpty()) {
            land.setZnNm("SOUTH");
        }

        if (details.getPin() != null) land.setPin(details.getPin());
        if (details.getLat() != null) land.setLat(details.getLat());
        if (details.getLongt() != null) land.setLongt(details.getLongt());

        // Store Supabase URL
        if (details.getLogo() != null) land.setLogo(details.getLogo());

        if (details.getSts() != null) land.setSts(details.getSts());
        if (details.getPhotos() != null) land.setPhotos(details.getPhotos());

        // Lease Validation
        if (land.getLeaseDt() != null &&
                land.getLeaseEndDt() != null &&
                land.getLeaseEndDt().isBefore(land.getLeaseDt())) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Lease End Date cannot be before Lease Start Date."));
        }

        Landmaster updated = landmasterRepository.save(land);

        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/lands/{id}")
    public ResponseEntity<Void> deleteLandmaster(@PathVariable Long id) {

        landmasterRepository.deleteById(id);

        return ResponseEntity.ok().build();
    }
}