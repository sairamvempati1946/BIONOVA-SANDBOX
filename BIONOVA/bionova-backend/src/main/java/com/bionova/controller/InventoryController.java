package com.bionova.controller;

import com.bionova.entity.inventory.*;
import com.bionova.repository.inventory.*;
import com.bionova.service.PlantScopeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    @Autowired
    private InventoryItemRepository itemRepository;

    @Autowired
    private InventoryCivilBomRepository civilBomRepository;

    @Autowired
    private InventoryFastenerRepository fastenerRepository;

    @Autowired
    private InventoryPipingRepository pipingRepository;

    @Autowired
    private InventoryWarrantyRepository warrantyRepository;

    @Autowired
    private InventoryAlertRepository alertRepository;

    @Autowired
    private InventoryWeighbridgeRepository weighbridgeRepository;

    @Autowired
    private InventoryVendorRepository vendorRepository;

    @Autowired
    private com.bionova.service.inventory.SkuGenerationService skuService;

    @Autowired
    private PlantScopeService plantScopeService;

    @Autowired
    private com.bionova.repository.PlantRepository plantRepository;

    private static ResponseEntity<?> conflict(String message) {
        return ResponseEntity.status(409).body(java.util.Map.of("message", message));
    }

    private static synchronized String nextSeqCode(String prefix, List<String> existingCodes) {
        long max = 0;
        for (String code : existingCodes) {
            if (code == null) continue;
            var m = java.util.regex.Pattern.compile("(\\d+)$").matcher(code.trim());
            if (m.find()) {
                try { max = Math.max(max, Long.parseLong(m.group(1))); } catch (Exception ignored) {}
            }
        }
        return String.format("%s-%d-%04d", prefix, java.time.LocalDate.now().getYear(), max + 1);
    }

    private static boolean codeExists(List<String> existingCodes, String code) {
        if (code == null || code.isBlank()) return false;
        return existingCodes.stream().anyMatch(c -> c != null && c.trim().equalsIgnoreCase(code.trim()));
    }

    /**
     * Copies every non-null field from the request entity onto the persisted
     * one (skipping id and immutable code fields), so partial PUT payloads
     * can never null-wipe untouched columns.
     */
    private static void mergeNonNull(Object existing, Object updated, String... preserveFields) {
        java.util.Set<String> preserve = new java.util.HashSet<>(java.util.Arrays.asList(preserveFields));
        preserve.add("id");
        for (java.lang.reflect.Field field : existing.getClass().getDeclaredFields()) {
            if (java.lang.reflect.Modifier.isStatic(field.getModifiers()) || preserve.contains(field.getName())) continue;
            try {
                field.setAccessible(true);
                Object value = field.get(updated);
                if (value != null) field.set(existing, value);
            } catch (Exception ignored) {
                // Field-level merge is best-effort; unknown/unreadable fields are skipped.
            }
        }
    }

    // --- 1. Agri & Core Stock Items ---
    @GetMapping("/items")
    public List<InventoryItem> getAllItems(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<InventoryItem> list = itemRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(item -> plantScopeService.isPlantMatch(item.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    /** Agri & Feedstock: an expiry date that parses and lies in the past is rejected. */
    private void validateItemExpiryDate(String expiryDate) {
        if (expiryDate == null || expiryDate.isBlank()) return;
        try {
            java.time.LocalDate expiry = java.time.LocalDate.parse(expiryDate.trim().split("T")[0]);
            if (expiry.isBefore(java.time.LocalDate.now(java.time.ZoneId.of("Asia/Kolkata")))) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.BAD_REQUEST,
                        "Expiry date cannot be in the past. Please select today or a future date.");
            }
        } catch (org.springframework.web.server.ResponseStatusException e) {
            throw e;
        } catch (Exception ignored) {
            // Unparseable legacy values are not rejected here.
        }
    }

    @PostMapping("/items")
    public ResponseEntity<?> createItem(@RequestBody InventoryItem item) {
        validateItemExpiryDate(item.getExpiryDate());
        item.setId(null);
        if (codeExists(itemRepository.findAll().stream().map(InventoryItem::getSku).toList(), item.getSku())) {
            return conflict("Already Exists: an item with this SKU already exists.");
        }
        if (item.getPlantLocation() == null || item.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) item.setPlantLocation(userPlant);
        }
        if (item.getSku() == null || item.getSku().isBlank()) {
            item.setSku(skuService.allocateNextSku(com.bionova.dto.inventory.SkuAllocateRequest.builder()
                    .category("AGRI")
                    .itemType("MZE")
                    .grade("A1")
                    .packSize("050")
                    .build()));
        }
        return ResponseEntity.ok(itemRepository.save(item));
    }

    @PutMapping("/items/{id}")
    public ResponseEntity<InventoryItem> updateItem(@PathVariable Long id, @RequestBody InventoryItem item) {
        validateItemExpiryDate(item.getExpiryDate());
        return itemRepository.findById(id).map(existing -> {
            mergeNonNull(existing, item, "sku");
            return ResponseEntity.ok(itemRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        if (!itemRepository.existsById(id)) return ResponseEntity.notFound().build();
        itemRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // --- 2. Civil Materials BOM ---
    @GetMapping("/civil-bom")
    public List<InventoryCivilBom> getAllCivilBom(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<InventoryCivilBom> list = civilBomRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(bom -> plantScopeService.isPlantMatch(bom.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/civil-bom")
    public ResponseEntity<?> createCivilBom(@RequestBody InventoryCivilBom bom) {
        bom.setId(null);
        if (codeExists(civilBomRepository.findAll().stream().map(InventoryCivilBom::getSpecCode).toList(), bom.getSpecCode())) {
            return conflict("Already Exists: a BOM item with this Spec Code already exists.");
        }
        if (bom.getPlantLocation() == null || bom.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) bom.setPlantLocation(userPlant);
        }
        if (bom.getSpecCode() == null || bom.getSpecCode().isBlank()) {
            bom.setSpecCode(skuService.allocateNextSku(com.bionova.dto.inventory.SkuAllocateRequest.builder()
                    .category("CIVIL_BOM")
                    .discipline("CIV")
                    .item("CON")
                    .specification("001")
                    .build()));
        }
        return ResponseEntity.ok(civilBomRepository.save(bom));
    }

    @PutMapping("/civil-bom/{id}")
    public ResponseEntity<InventoryCivilBom> updateCivilBom(@PathVariable Long id, @RequestBody InventoryCivilBom bom) {
        return civilBomRepository.findById(id).map(existing -> {
            mergeNonNull(existing, bom, "specCode");
            return ResponseEntity.ok(civilBomRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/civil-bom/{id}")
    public ResponseEntity<Void> deleteCivilBom(@PathVariable Long id) {
        if (!civilBomRepository.existsById(id)) return ResponseEntity.notFound().build();
        civilBomRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // --- 3. Fasteners & Hardware ---
    @GetMapping("/fasteners")
    public List<InventoryFastener> getAllFasteners(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<InventoryFastener> list = fastenerRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(f -> plantScopeService.isPlantMatch(f.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/fasteners")
    public ResponseEntity<?> createFastener(@RequestBody InventoryFastener fastener) {
        fastener.setId(null);
        if (codeExists(fastenerRepository.findAll().stream().map(InventoryFastener::getItemCode).toList(), fastener.getItemCode())) {
            return conflict("Already Exists: a fastener with this Item Code already exists.");
        }
        if (fastener.getPlantLocation() == null || fastener.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) fastener.setPlantLocation(userPlant);
        }
        if (fastener.getItemCode() == null || fastener.getItemCode().isBlank()) {
            fastener.setItemCode(skuService.allocateNextSku(com.bionova.dto.inventory.SkuAllocateRequest.builder()
                    .category("FASTENERS")
                    .fastenerType("BLT")
                    .material("SS304")
                    .diameter("M12")
                    .length("050")
                    .fastenerGrade("G8")
                    .build()));
        }
        return ResponseEntity.ok(fastenerRepository.save(fastener));
    }

    @PutMapping("/fasteners/{id}")
    public ResponseEntity<InventoryFastener> updateFastener(@PathVariable Long id, @RequestBody InventoryFastener fastener) {
        return fastenerRepository.findById(id).map(existing -> {
            mergeNonNull(existing, fastener, "itemCode");
            return ResponseEntity.ok(fastenerRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/fasteners/{id}")
    public ResponseEntity<Void> deleteFastener(@PathVariable Long id) {
        if (!fastenerRepository.existsById(id)) return ResponseEntity.notFound().build();
        fastenerRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // --- 4. Piping & Instrumentation ---
    @GetMapping("/piping")
    public List<InventoryPiping> getAllPiping(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<InventoryPiping> list = pipingRepository.findAll();
        if (!plantScopeService.requiresFiltering(plantScope)) {
            return list;
        }
        // Legacy visibility rule: in addition to records positively scoped to
        // the caller, include legacy/unassigned rows whose plant_location is
        // blank or is free-text warehouse rack text matching NO known plant
        // in plant_master. Only records positively assigned to a known plant
        // outside the caller's scope stay hidden — existing DB data is
        // therefore never wiped from the list by historical conflation of
        // warehouse location into plant_location.
        java.util.List<String> knownPlantNames = plantRepository.findAll().stream()
                .map(com.bionova.entity.PlantMaster::getPltNm)
                .filter(name -> name != null && !name.isBlank())
                .toList();
        return list.stream()
                .filter(p -> {
                    String loc = p.getPlantLocation();
                    if (plantScopeService.isPlantMatch(loc, plantScope)) return true;
                    if (loc == null || loc.isBlank()) return true;
                    return knownPlantNames.stream()
                            .noneMatch(known -> plantScopeService.isPlantMatch(loc, known));
                })
                .toList();
    }

    @PostMapping("/piping")
    public ResponseEntity<?> createPiping(@RequestBody InventoryPiping piping) {
        piping.setId(null);
        if (codeExists(pipingRepository.findAll().stream().map(InventoryPiping::getTagNo).toList(), piping.getTagNo())) {
            return conflict("Already Exists: a piping item with this Tag No already exists.");
        }
        // Canonical plant stamp: plant users always get their assigned plant;
        // company users keep a valid in-scope plant, otherwise blank
        // (blank is company-visible; a rack-text/out-of-scope value would
        // make the record vanish from the scoped GET after refresh).
        String userPlant = plantScopeService.resolveUserPlantName();
        if (userPlant != null) {
            piping.setPlantLocation(userPlant);
        } else if (piping.getPlantLocation() != null && !piping.getPlantLocation().isBlank()) {
            PlantScopeService.Scope scope = plantScopeService.resolveScope(null);
            if (plantScopeService.requiresFiltering(scope)
                    && !plantScopeService.isPlantMatch(piping.getPlantLocation(), scope)) {
                piping.setPlantLocation(null);
            }
        }
        if (piping.getTagNo() == null || piping.getTagNo().isBlank()) {
            piping.setTagNo(skuService.allocateNextSku(com.bionova.dto.inventory.SkuAllocateRequest.builder()
                    .category("PIPING")
                    .pipingType("ELB")
                    .pipingMaterial("CS")
                    .pipingSize("050")
                    .pressureClass("150")
                    .build()));
        }
        return ResponseEntity.ok(pipingRepository.save(piping));
    }

    @PutMapping("/piping/{id}")
    public ResponseEntity<InventoryPiping> updatePiping(@PathVariable Long id, @RequestBody InventoryPiping piping) {
        // Same canonical stamp as POST (see createPiping): never let an
        // out-of-scope plant value hide the record from scoped GETs.
        String userPlant = plantScopeService.resolveUserPlantName();
        if (userPlant != null) {
            piping.setPlantLocation(userPlant);
        } else if (piping.getPlantLocation() != null && !piping.getPlantLocation().isBlank()) {
            PlantScopeService.Scope scope = plantScopeService.resolveScope(null);
            if (plantScopeService.requiresFiltering(scope)
                    && !plantScopeService.isPlantMatch(piping.getPlantLocation(), scope)) {
                piping.setPlantLocation(null);
            }
        }
        return pipingRepository.findById(id).map(existing -> {
            mergeNonNull(existing, piping, "tagNo");
            return ResponseEntity.ok(pipingRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/piping/{id}")
    public ResponseEntity<Void> deletePiping(@PathVariable Long id) {
        if (!pipingRepository.existsById(id)) return ResponseEntity.notFound().build();
        pipingRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // --- 5. Equipment Warranties ---
    @GetMapping("/warranties")
    public List<InventoryWarranty> getAllWarranties(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<InventoryWarranty> list = warrantyRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(w -> plantScopeService.isPlantMatch(w.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/warranties")
    public ResponseEntity<InventoryWarranty> createWarranty(@RequestBody InventoryWarranty warranty) {
        warranty.setId(null);
        // Server-assigned asset tag (never Date.now()-based client values).
        warranty.setTagCode(nextSeqCode("EQ",
                warrantyRepository.findAll().stream().map(InventoryWarranty::getTagCode).toList()));
        if (warranty.getPlantLocation() == null || warranty.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) warranty.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(warrantyRepository.save(warranty));
    }

    @PutMapping("/warranties/{id}")
    public ResponseEntity<InventoryWarranty> updateWarranty(@PathVariable Long id, @RequestBody InventoryWarranty warranty) {
        return warrantyRepository.findById(id).map(existing -> {
            mergeNonNull(existing, warranty, "tagCode");
            return ResponseEntity.ok(warrantyRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/warranties/{id}")
    public ResponseEntity<Void> deleteWarranty(@PathVariable Long id) {
        if (!warrantyRepository.existsById(id)) return ResponseEntity.notFound().build();
        warrantyRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // --- 6. Stock Expiry & Low Stock Alerts ---
    @GetMapping("/alerts")
    public List<InventoryAlert> getAllAlerts(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<InventoryAlert> list = alertRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(a -> plantScopeService.isPlantMatch(a.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/alerts")
    public ResponseEntity<InventoryAlert> createAlert(@RequestBody InventoryAlert alert) {
        alert.setId(null);
        if (alert.getPlantLocation() == null || alert.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) alert.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(alertRepository.save(alert));
    }

    @PutMapping("/alerts/{id}")
    public ResponseEntity<InventoryAlert> updateAlert(@PathVariable Long id, @RequestBody InventoryAlert alert) {
        return alertRepository.findById(id).map(existing -> {
            mergeNonNull(existing, alert);
            return ResponseEntity.ok(alertRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/alerts/{id}")
    public ResponseEntity<Void> deleteAlert(@PathVariable Long id) {
        if (!alertRepository.existsById(id)) return ResponseEntity.notFound().build();
        alertRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // --- 7. Warehouse & Weighbridge Live Logs ---
    @GetMapping("/weighbridge")
    public List<InventoryWeighbridge> getAllWeighbridge(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<InventoryWeighbridge> list = weighbridgeRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(wb -> plantScopeService.isPlantMatch(wb.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/weighbridge")
    public ResponseEntity<InventoryWeighbridge> createWeighbridge(@RequestBody InventoryWeighbridge wb) {
        wb.setId(null);
        if (wb.getGrossWeight() == null || !Double.isFinite(wb.getGrossWeight()) || wb.getGrossWeight() <= 0) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Gross Weight must be greater than 0.");
        }
        if (wb.getMoisturePercent() != null && (wb.getMoisturePercent() < 0 || wb.getMoisturePercent() > 100)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Moisture Percent must be between 0 and 100.");
        }
        wb.setSlipNo(nextSeqCode("WB",
                weighbridgeRepository.findAll().stream().map(InventoryWeighbridge::getSlipNo).toList()));
        if (wb.getPlantLocation() == null || wb.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) wb.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(weighbridgeRepository.save(wb));
    }

    @PutMapping("/weighbridge/{id}")
    public ResponseEntity<InventoryWeighbridge> updateWeighbridge(@PathVariable Long id, @RequestBody InventoryWeighbridge wb) {
        return weighbridgeRepository.findById(id).map(existing -> {
            mergeNonNull(existing, wb, "slipNo");
            return ResponseEntity.ok(weighbridgeRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/weighbridge/{id}")
    public ResponseEntity<Void> deleteWeighbridge(@PathVariable Long id) {
        if (!weighbridgeRepository.existsById(id)) return ResponseEntity.notFound().build();
        weighbridgeRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // --- 8. Multi-Tier Vendors ---
    @GetMapping("/vendors")
    public List<InventoryVendor> getAllVendors(@RequestParam(required = false) String plantLocation) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantLocation);
        List<InventoryVendor> list = vendorRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(v -> plantScopeService.isPlantMatch(v.getPlantLocation(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/vendors")
    public ResponseEntity<?> createVendor(@RequestBody InventoryVendor vendor) {
        vendor.setId(null);
        String dupError = checkVendorDuplicates(vendor, null);
        if (dupError != null) {
            return ResponseEntity.status(409).body(java.util.Map.of("message", dupError));
        }
        if (vendor.getPlantLocation() == null || vendor.getPlantLocation().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) vendor.setPlantLocation(userPlant);
        }
        return ResponseEntity.ok(vendorRepository.save(vendor));
    }

    @PutMapping("/vendors/{id}")
    public ResponseEntity<?> updateVendor(@PathVariable Long id, @RequestBody InventoryVendor vendor) {
        String dupError = checkVendorDuplicates(vendor, id);
        if (dupError != null) {
            return ResponseEntity.status(409).body(java.util.Map.of("message", dupError));
        }
        return vendorRepository.findById(id).map(existing -> {
            mergeNonNull(existing, vendor, "vendorCode");
            return ResponseEntity.ok(vendorRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    private String checkVendorDuplicates(InventoryVendor vendor, Long excludeId) {
        List<InventoryVendor> all = vendorRepository.findAll();
        for (InventoryVendor existing : all) {
            if (excludeId != null && excludeId.equals(existing.getId())) continue;
            if (vendor.getGstin() != null && !vendor.getGstin().isBlank()
                    && existing.getGstin() != null && existing.getGstin().equalsIgnoreCase(vendor.getGstin().trim())) {
                return "A vendor with this GSTIN already exists.";
            }
            if (vendor.getPan() != null && !vendor.getPan().isBlank()
                    && existing.getPan() != null && existing.getPan().equalsIgnoreCase(vendor.getPan().trim())) {
                return "A vendor with this PAN already exists.";
            }
            if (vendor.getUdyamRegNo() != null && !vendor.getUdyamRegNo().isBlank()
                    && existing.getUdyamRegNo() != null && existing.getUdyamRegNo().equalsIgnoreCase(vendor.getUdyamRegNo().trim())) {
                return "A vendor with this Udyam Registration Number already exists.";
            }
            if (vendor.getVendorCode() != null && !vendor.getVendorCode().isBlank()
                    && existing.getVendorCode() != null && existing.getVendorCode().equalsIgnoreCase(vendor.getVendorCode().trim())) {
                return "A vendor with this Vendor Code already exists.";
            }
        }
        return null;
    }

    @DeleteMapping("/vendors/{id}")
    public ResponseEntity<Void> deleteVendor(@PathVariable Long id) {
        if (!vendorRepository.existsById(id)) return ResponseEntity.notFound().build();
        vendorRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}
