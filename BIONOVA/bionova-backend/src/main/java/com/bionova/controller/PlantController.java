package com.bionova.controller;

import com.bionova.entity.PlantMaster;
import com.bionova.repository.PlantRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PlantController {

    @Autowired
    private PlantRepository plantRepository;

    @Autowired
    private com.bionova.repository.StateRepository stateRepository;

    @Autowired
    private com.bionova.service.MasterDataService masterDataService;

    @GetMapping("/plants")
    public List<PlantMaster> getPlants() {
        return masterDataService.getAllPlants();
    }
    
    @GetMapping("/plants/{id}")
    public ResponseEntity<PlantMaster> getPlantById(@PathVariable Long id) {
        return plantRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/plants/by-company/{coyId}")
    public List<PlantMaster> getPlantsByCompany(@PathVariable Long coyId) {
        return plantRepository.findByCoyId(coyId);
    }

    private static synchronized String nextPlantCode(java.util.List<PlantMaster> all) {
        long max = 0;
        for (PlantMaster p : all) {
            String code = p.getPltCd();
            if (code == null) continue;
            var m = java.util.regex.Pattern.compile("(\\d+)$").matcher(code.trim());
            if (m.find()) {
                try { max = Math.max(max, Long.parseLong(m.group(1))); } catch (Exception ignored) {}
            }
        }
        return String.format("PLT-%03d", max + 1);
    }

    @PostMapping("/plants")
    public synchronized ResponseEntity<?> savePlant(@RequestBody PlantMaster plant) {
        // Server assigns the plant code authoritatively (DB max sequence);
        // replaces the broken random fallback that collided on the unique column.
        plant.setPltCd(nextPlantCode(plantRepository.findAll()));

        if (plant.getStId() != null) {
            stateRepository.findById(plant.getStId()).ifPresent(state -> {
                plant.setZnNm(state.getZnNm());
            });
        }

        if (plant.getZnNm() == null || plant.getZnNm().trim().isEmpty()) {
            plant.setZnNm("SOUTH");
        }

        PlantMaster savedPlant = plantRepository.save(plant);
        masterDataService.evictPlantCache();
        return ResponseEntity.ok(savedPlant);
    }

    @PutMapping("/plants/{id}")
    public ResponseEntity<?> updatePlant(@PathVariable Long id, @RequestBody PlantMaster details) {
        PlantMaster plant = plantRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Plant not found"));

        // pltCd is immutable once issued.
        if (details.getCoyId() != null) plant.setCoyId(details.getCoyId());
        if (details.getPltNm() != null) plant.setPltNm(details.getPltNm());
        if (details.getCap() != null) plant.setCap(details.getCap());
        if (details.getEmail() != null) plant.setEmail(details.getEmail());
        if (details.getAddr() != null) plant.setAddr(details.getAddr());
        if (details.getDist() != null) plant.setDist(details.getDist());
        if (details.getStId() != null) plant.setStId(details.getStId());

        if (details.getStId() != null) {
            stateRepository.findById(details.getStId()).ifPresent(state -> {
                plant.setZnNm(state.getZnNm());
            });
        } else if (details.getZnNm() != null && !details.getZnNm().trim().isEmpty()) {
            plant.setZnNm(details.getZnNm());
        }

        if (plant.getZnNm() == null || plant.getZnNm().trim().isEmpty()) {
            plant.setZnNm("SOUTH");
        }

        if (details.getPin() != null) plant.setPin(details.getPin());
        if (details.getWrkDaysPerWk() != null) plant.setWrkDaysPerWk(details.getWrkDaysPerWk());
        if (details.getLat() != null) plant.setLat(details.getLat());
        if (details.getLongt() != null) plant.setLongt(details.getLongt());
        if (details.getLogo() != null) plant.setLogo(details.getLogo());
        if (details.getAddlRem() != null) plant.setAddlRem(details.getAddlRem());
        if (details.getSts() != null) plant.setSts(details.getSts());
        PlantMaster saved = plantRepository.save(plant);
        masterDataService.evictPlantCache();
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/plants/{id}")
    public ResponseEntity<Void> deletePlant(@PathVariable("id") Long id) {
        plantRepository.deleteById(id);
        masterDataService.evictPlantCache();
        return ResponseEntity.ok().build();
    }
}