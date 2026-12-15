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

    @PostMapping("/suppliers")
    public ResponseEntity<ProcurementSupplier> createSupplier(@RequestBody ProcurementSupplier supplier) {
        supplier.setId(null);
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
            // null on every save (BN-QA-242).
            if (updated.getSupplierCode() != null) existing.setSupplierCode(updated.getSupplierCode());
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
    public ResponseEntity<PurchaseRequisition> createRequisition(@RequestBody PurchaseRequisition pr) {
        pr.setId(null);
        if (pr.getPlantFacility() == null || pr.getPlantFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) pr.setPlantFacility(userPlant);
        }
        return ResponseEntity.ok(requisitionRepository.save(pr));
    }

    @PutMapping("/requisitions/{id}")
    public ResponseEntity<PurchaseRequisition> updateRequisition(@PathVariable Long id, @RequestBody PurchaseRequisition updated) {
        return requisitionRepository.findById(id).map(existing -> {
            existing.setPrNumber(updated.getPrNumber());
            existing.setDepartment(updated.getDepartment());
            existing.setPlantFacility(updated.getPlantFacility());
            existing.setPriority(updated.getPriority());
            existing.setRequiredDate(updated.getRequiredDate());
            existing.setJustification(updated.getJustification());
            existing.setStatus(updated.getStatus());
            existing.setEstTotalCost(updated.getEstTotalCost());
            existing.setRequestedBy(updated.getRequestedBy());
            existing.setApprovedBy(updated.getApprovedBy());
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
    public ResponseEntity<PurchaseOrder> createPurchaseOrder(@RequestBody PurchaseOrder po) {
        validatePoDates(po.getOrderDate(), po.getDeliveryDate());
        po.setId(null);
        if (po.getPlantFacility() == null || po.getPlantFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) po.setPlantFacility(userPlant);
        }
        if (po.getPoNumber() == null || po.getPoNumber().trim().isEmpty()) {
            po.setPoNumber(generateNextPoNumber());
        }
        return ResponseEntity.ok(purchaseOrderRepository.save(po));
    }

    @PutMapping("/purchase-orders/{id}")
    public ResponseEntity<PurchaseOrder> updatePurchaseOrder(@PathVariable Long id, @RequestBody PurchaseOrder updated) {
        validatePoDates(updated.getOrderDate(), updated.getDeliveryDate());
        return purchaseOrderRepository.findById(id).map(existing -> {
            existing.setPoNumber(updated.getPoNumber());
            existing.setSupplierName(updated.getSupplierName());
            existing.setSupplierId(updated.getSupplierId());
            existing.setPlantFacility(updated.getPlantFacility());
            existing.setOrderDate(updated.getOrderDate());
            existing.setDeliveryDate(updated.getDeliveryDate());
            existing.setPaymentTerms(updated.getPaymentTerms());
            existing.setDeliveryTerms(updated.getDeliveryTerms());
            existing.setShippingAddress(updated.getShippingAddress());
            existing.setSubtotal(updated.getSubtotal());
            existing.setTaxAmount(updated.getTaxAmount());
            existing.setTotalAmount(updated.getTotalAmount());
            existing.setStatus(updated.getStatus());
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
    public ResponseEntity<DeliveryNote> createDeliveryNote(@RequestBody DeliveryNote note) {
        note.setId(null);
        if (note.getPlantFacility() == null || note.getPlantFacility().isBlank()) {
            String userPlant = plantScopeService.resolveUserPlantName();
            if (userPlant != null) note.setPlantFacility(userPlant);
        }
        return ResponseEntity.ok(deliveryNoteRepository.save(note));
    }

    @PutMapping("/delivery-notes/{id}")
    public ResponseEntity<DeliveryNote> updateDeliveryNote(@PathVariable Long id, @RequestBody DeliveryNote updated) {
        return deliveryNoteRepository.findById(id).map(existing -> {
            existing.setGrnNumber(updated.getGrnNumber());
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
