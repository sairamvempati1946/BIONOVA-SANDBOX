package com.bionova.controller;

import com.bionova.entity.procurement.*;
import com.bionova.repository.procurement.*;
import com.bionova.service.PlantScopeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/procurement")
public class ProcurementController {

    @Autowired
    private ProcurementSupplierRepository supplierRepository;

    @Autowired
    private PurchaseRequisitionRepository requisitionRepository;

    @Autowired
    private PurchaseOrderRepository purchaseOrderRepository;

    @Autowired
    private DeliveryNoteRepository deliveryNoteRepository;

    @Autowired
    private PlantScopeService plantScopeService;

    // --- Suppliers ---
    @GetMapping("/suppliers")
    public List<ProcurementSupplier> getSuppliers(@RequestParam(required = false) String plantFacility) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantFacility);
        List<ProcurementSupplier> list = supplierRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(s -> plantScopeService.isPlantMatch(s.getPlantFacility(), plantScope))
                    .toList();
        }
        return list;
    }

    private synchronized String nextSequentialCode(String prefix, List<String> existingCodes) {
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

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private ResponseEntity<?> conflict(String message) {
        return ResponseEntity.status(409).body(java.util.Map.of("message", message));
    }

    @PostMapping("/suppliers")
    public ResponseEntity<?> createSupplier(@RequestBody ProcurementSupplier supplier) {
        supplier.setId(null);
        if (supplier.getSupplierCode() == null || supplier.getSupplierCode().isBlank()) {
            supplier.setSupplierCode(nextSequentialCode("SUP",
                    supplierRepository.findAll().stream().map(ProcurementSupplier::getSupplierCode).toList()));
        } else if (codeExists(supplierRepository.findAll().stream().map(ProcurementSupplier::getSupplierCode).toList(), supplier.getSupplierCode())) {
            return conflict("Already Exists: a supplier with this Supplier Code already exists.");
        }
        if (supplier.getPlantFacility() == null || supplier.getPlantFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) supplier.setPlantFacility(userPlant);
        }
        return ResponseEntity.ok(supplierRepository.save(supplier));
    }

    @PutMapping("/suppliers/{id}")
    public ResponseEntity<ProcurementSupplier> updateSupplier(@PathVariable Long id, @RequestBody ProcurementSupplier updated) {
        return supplierRepository.findById(id).map(existing -> {
            // Only overwrite with non-null values so fields the edit form does
            // not carry (supplierCode, plant, msmeType, ...) are not wiped to
            // null on every save (BN-QA-242). supplierCode itself is immutable.
            if (updated.getSupplierCode() != null && !updated.getSupplierCode().isBlank()
                    && existing.getSupplierCode() == null) existing.setSupplierCode(updated.getSupplierCode());
            if (updated.getName() != null) existing.setName(updated.getName());
            if (updated.getTier() != null) existing.setTier(updated.getTier());
            if (updated.getCategory() != null) existing.setCategory(updated.getCategory());
            if (updated.getContactPerson() != null) existing.setContactPerson(updated.getContactPerson());
            if (updated.getPhone() != null) existing.setPhone(updated.getPhone());
            if (updated.getEmail() != null) existing.setEmail(updated.getEmail());
            if (updated.getPlantFacility() != null && !updated.getPlantFacility().isBlank()) existing.setPlantFacility(updated.getPlantFacility());
            if (updated.getGstin() != null) existing.setGstin(updated.getGstin());
            if (updated.getPanNo() != null) existing.setPanNo(updated.getPanNo());
            if (updated.getUdyamRegNo() != null) existing.setUdyamRegNo(updated.getUdyamRegNo());
            if (updated.getMsmeType() != null) existing.setMsmeType(updated.getMsmeType());
            if (updated.getRating() != null) existing.setRating(updated.getRating());
            if (updated.getActivePosCount() != null) existing.setActivePosCount(updated.getActivePosCount());
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
            if (updated.getPaymentTerms() != null) existing.setPaymentTerms(updated.getPaymentTerms());
            if (updated.getAddress() != null) existing.setAddress(updated.getAddress());
            return ResponseEntity.ok(supplierRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/suppliers/{id}")
    public ResponseEntity<Void> deleteSupplier(@PathVariable Long id) {
        if (!supplierRepository.existsById(id)) return ResponseEntity.notFound().build();
        supplierRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Requisitions ---
    @GetMapping("/requisitions")
    public List<PurchaseRequisition> getRequisitions(@RequestParam(required = false) String plantFacility) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantFacility);
        List<PurchaseRequisition> list = requisitionRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(r -> plantScopeService.isPlantMatch(r.getPlantFacility(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/requisitions")
    public synchronized ResponseEntity<?> createRequisition(@RequestBody PurchaseRequisition pr) {
        pr.setId(null);
        if (pr.getPrNumber() == null || pr.getPrNumber().isBlank()) {
            pr.setPrNumber(nextSequentialCode("PR",
                    requisitionRepository.findAll().stream().map(PurchaseRequisition::getPrNumber).toList()));
        } else if (codeExists(requisitionRepository.findAll().stream().map(PurchaseRequisition::getPrNumber).toList(), pr.getPrNumber())) {
            return conflict("Already Exists: a purchase requisition with this PR Number already exists.");
        }
        if (pr.getPlantFacility() == null || pr.getPlantFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) pr.setPlantFacility(userPlant);
        }
        return ResponseEntity.ok(requisitionRepository.save(pr));
    }

    @PutMapping("/requisitions/{id}")
    public ResponseEntity<PurchaseRequisition> updateRequisition(@PathVariable Long id, @RequestBody PurchaseRequisition updated) {
        return requisitionRepository.findById(id).map(existing -> {
            // prNumber is immutable once issued; null-guard every other field.
            if (updated.getDepartment() != null) existing.setDepartment(updated.getDepartment());
            if (!isBlank(updated.getPlantFacility())) existing.setPlantFacility(updated.getPlantFacility());
            if (updated.getPriority() != null) existing.setPriority(updated.getPriority());
            if (updated.getRequiredDate() != null) existing.setRequiredDate(updated.getRequiredDate());
            if (updated.getJustification() != null) existing.setJustification(updated.getJustification());
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
            if (updated.getEstTotalCost() != null) existing.setEstTotalCost(updated.getEstTotalCost());
            if (updated.getRequestedBy() != null) existing.setRequestedBy(updated.getRequestedBy());
            if (updated.getApprovedBy() != null) existing.setApprovedBy(updated.getApprovedBy());
            if (updated.getItems() != null) {
                existing.setItems(updated.getItems());
            }
            return ResponseEntity.ok(requisitionRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/requisitions/{id}")
    public ResponseEntity<Void> deleteRequisition(@PathVariable Long id) {
        if (!requisitionRepository.existsById(id)) return ResponseEntity.notFound().build();
        requisitionRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Purchase Orders ---
    @GetMapping("/purchase-orders")
    public List<PurchaseOrder> getPurchaseOrders(@RequestParam(required = false) String plantFacility) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantFacility);
        List<PurchaseOrder> list = purchaseOrderRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(po -> plantScopeService.isPlantMatch(po.getPlantFacility(), plantScope))
                    .toList();
        }
        return list;
    }

    @GetMapping("/next-po-number")
    public ResponseEntity<Map<String, String>> getNextPoNumber() {
        String nextPoNumber = generateNextPoNumber();
        int currentYear = java.time.LocalDate.now().getYear();
        return ResponseEntity.ok(Map.of(
            "nextPoNumber", nextPoNumber,
            "year", String.valueOf(currentYear)
        ));
    }

    private synchronized String generateNextPoNumber() {
        int currentYear = java.time.LocalDate.now().getYear();
        String prefix = "PO-" + currentYear + "-";
        List<PurchaseOrder> allOrders = purchaseOrderRepository.findAll();
        int maxSeq = 0;
        for (PurchaseOrder po : allOrders) {
            if (po.getPoNumber() != null && po.getPoNumber().startsWith(prefix)) {
                try {
                    String digitsOnly = po.getPoNumber().substring(prefix.length()).replaceAll("[^0-9]", "").trim();
                    if (!digitsOnly.isEmpty()) {
                        int seq = Integer.parseInt(digitsOnly);
                        if (seq > maxSeq) {
                            maxSeq = seq;
                        }
                    }
                } catch (Exception ignored) {}
            }
        }
        return String.format("PO-%d-%04d", currentYear, maxSeq + 1);
    }

    /** Parses DD-MM-YYYY, YYYY-MM-DD and ISO datetime values; null if unparseable/blank. */
    private java.time.LocalDate parseFlexibleDate(String value) {
        if (value == null || value.isBlank()) return null;
        String clean = value.trim().split("T")[0].trim();
        try {
            if (clean.matches("^\\d{2}-\\d{2}-\\d{4}$")) {
                String[] p = clean.split("-");
                return java.time.LocalDate.of(Integer.parseInt(p[2]), Integer.parseInt(p[1]), Integer.parseInt(p[0]));
            }
            return java.time.LocalDate.parse(clean);
        } catch (Exception e) {
            return null;
        }
    }

    private void validatePoDates(String orderDate, String deliveryDate) {
        java.time.LocalDate order = parseFlexibleDate(orderDate);
        java.time.LocalDate delivery = parseFlexibleDate(deliveryDate);
        if (order != null && delivery != null && delivery.isBefore(order)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Expected Delivery Date cannot be earlier than PO Order Date.");
        }
    }

    @PostMapping("/purchase-orders")
    public synchronized ResponseEntity<?> createPurchaseOrder(@RequestBody PurchaseOrder po) {
        validatePoDates(po.getOrderDate(), po.getDeliveryDate());
        po.setId(null);
        if (po.getPlantFacility() == null || po.getPlantFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) po.setPlantFacility(userPlant);
        }
        // Atomic generate+insert (synchronized): concurrent blank/dup creates
        // can no longer mint the same PO number.
        if (po.getPoNumber() == null || po.getPoNumber().trim().isEmpty()) {
            po.setPoNumber(generateNextPoNumber());
        } else if (codeExists(purchaseOrderRepository.findAll().stream().map(PurchaseOrder::getPoNumber).toList(), po.getPoNumber())) {
            return conflict("Already Exists: a purchase order with this PO Number already exists.");
        }
        return ResponseEntity.ok(purchaseOrderRepository.save(po));
    }

    @PutMapping("/purchase-orders/{id}")
    public ResponseEntity<PurchaseOrder> updatePurchaseOrder(@PathVariable Long id, @RequestBody PurchaseOrder updated) {
        validatePoDates(updated.getOrderDate(), updated.getDeliveryDate());
        return purchaseOrderRepository.findById(id).map(existing -> {
            // poNumber immutable; null-guard all other fields.
            if (updated.getSupplierName() != null) existing.setSupplierName(updated.getSupplierName());
            if (updated.getSupplierId() != null) existing.setSupplierId(updated.getSupplierId());
            if (!isBlank(updated.getPlantFacility())) existing.setPlantFacility(updated.getPlantFacility());
            if (updated.getOrderDate() != null) existing.setOrderDate(updated.getOrderDate());
            if (updated.getDeliveryDate() != null) existing.setDeliveryDate(updated.getDeliveryDate());
            if (updated.getPaymentTerms() != null) existing.setPaymentTerms(updated.getPaymentTerms());
            if (updated.getDeliveryTerms() != null) existing.setDeliveryTerms(updated.getDeliveryTerms());
            if (updated.getShippingAddress() != null) existing.setShippingAddress(updated.getShippingAddress());
            if (updated.getSubtotal() != null) existing.setSubtotal(updated.getSubtotal());
            if (updated.getTaxAmount() != null) existing.setTaxAmount(updated.getTaxAmount());
            if (updated.getTotalAmount() != null) existing.setTotalAmount(updated.getTotalAmount());
            if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
            if (updated.getItems() != null) {
                existing.setItems(updated.getItems());
            }
            return ResponseEntity.ok(purchaseOrderRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/purchase-orders/{id}")
    public ResponseEntity<Void> deletePurchaseOrder(@PathVariable Long id) {
        if (!purchaseOrderRepository.existsById(id)) return ResponseEntity.notFound().build();
        purchaseOrderRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- Delivery Notes ---
    @GetMapping("/delivery-notes")
    public List<DeliveryNote> getDeliveryNotes(@RequestParam(required = false) String plantFacility) {
        PlantScopeService.Scope plantScope = plantScopeService.resolveScope(plantFacility);
        List<DeliveryNote> list = deliveryNoteRepository.findAll();
        if (plantScopeService.requiresFiltering(plantScope)) {
            return list.stream()
                    .filter(dn -> plantScopeService.isPlantMatch(dn.getPlantFacility(), plantScope))
                    .toList();
        }
        return list;
    }

    @PostMapping("/delivery-notes")
    public synchronized ResponseEntity<?> createDeliveryNote(@RequestBody DeliveryNote note) {
        note.setId(null);
        if (isBlank(note.getGrnNumber())) {
            note.setGrnNumber(nextSequentialCode("GRN",
                    deliveryNoteRepository.findAll().stream().map(DeliveryNote::getGrnNumber).toList()));
        } else if (codeExists(deliveryNoteRepository.findAll().stream().map(DeliveryNote::getGrnNumber).toList(), note.getGrnNumber())) {
            return conflict("Already Exists: a GRN with this GRN Number already exists.");
        }
        if (note.getPlantFacility() == null || note.getPlantFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) note.setPlantFacility(userPlant);
        }
        return ResponseEntity.ok(deliveryNoteRepository.save(note));
    }

    @PutMapping("/delivery-notes/{id}")
    public ResponseEntity<DeliveryNote> updateDeliveryNote(@PathVariable Long id, @RequestBody DeliveryNote updated) {
        return deliveryNoteRepository.findById(id).map(existing -> {
            // grnNumber immutable once issued.
            existing.setPoNumber(updated.getPoNumber());
            existing.setSupplierName(updated.getSupplierName());
            existing.setTransporter(updated.getTransporter());
            existing.setVehicleNo(updated.getVehicleNo());
            if (updated.getEWayBill() != null && !updated.getEWayBill().isBlank()) {
                existing.setEWayBill(updated.getEWayBill());
            }
            existing.setReceivedDate(updated.getReceivedDate());
            existing.setReceivingZone(updated.getReceivingZone());
            existing.setOrderedQty(updated.getOrderedQty());
            existing.setDispatchedQty(updated.getDispatchedQty());
            existing.setReceivedQty(updated.getReceivedQty());
            existing.setAcceptedQty(updated.getAcceptedQty());
            existing.setRejectedQty(updated.getRejectedQty());
            existing.setInspectionStatus(updated.getInspectionStatus());
            existing.setRemarks(updated.getRemarks());
            if (updated.getPlantFacility() != null && !updated.getPlantFacility().isBlank()) {
                existing.setPlantFacility(updated.getPlantFacility());
            }
            return ResponseEntity.ok(deliveryNoteRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/delivery-notes/{id}")
    public ResponseEntity<Void> deleteDeliveryNote(@PathVariable Long id) {
        if (!deliveryNoteRepository.existsById(id)) return ResponseEntity.notFound().build();
        deliveryNoteRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
