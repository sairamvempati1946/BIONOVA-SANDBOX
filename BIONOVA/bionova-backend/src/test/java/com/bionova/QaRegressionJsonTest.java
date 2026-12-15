package com.bionova;

import com.bionova.entity.inventory.InventoryPiping;
import com.bionova.entity.procurement.DeliveryNote;
import com.bionova.entity.procurement.ProcurementSupplier;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Regression tests for the JSON property-name fixes behind BN-QA-208/213
 * (GRN eWayBill), BN-QA-242 (supplier PAN/Udyam) and BN-QA-246 (P&ID fields).
 * Lombok getters like getEWayBill() otherwise serialize as "EWayBill", so the
 * frontend's "eWayBill" key was silently dropped on create/update.
 */
class QaRegressionJsonTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void deliveryNoteSerializesAsEWayBill() throws Exception {
        DeliveryNote note = new DeliveryNote();
        note.setEWayBill("241899210842");
        String json = mapper.writeValueAsString(note);
        assertTrue(json.contains("\"eWayBill\":\"241899210842\""), json);
        assertFalse(json.contains("\"EWayBill\""), json);
    }

    @Test
    void deliveryNoteDeserializesBothEwayBillKeys() throws Exception {
        DeliveryNote a = mapper.readValue("{\"eWayBill\":\"123456789012\"}", DeliveryNote.class);
        assertEquals("123456789012", a.getEWayBill());
        DeliveryNote b = mapper.readValue("{\"EWayBill\":\"210987654321\"}", DeliveryNote.class);
        assertEquals("210987654321", b.getEWayBill());
    }

    @Test
    void supplierPanAndUdyamRoundTrip() throws Exception {
        ProcurementSupplier supplier = mapper.readValue(
                "{\"pan\":\"AAACB1234F\",\"udyamRegNo\":\"UDYAM-TS-02-0004821\"}", ProcurementSupplier.class);
        assertEquals("AAACB1234F", supplier.getPanNo());
        assertEquals("UDYAM-TS-02-0004821", supplier.getUdyamRegNo());
        String json = mapper.writeValueAsString(supplier);
        assertTrue(json.contains("\"panNo\":\"AAACB1234F\""), json);
        assertTrue(json.contains("\"pan\":\"AAACB1234F\""), json);
        assertTrue(json.contains("\"udyamRegNo\":\"UDYAM-TS-02-0004821\""), json);
    }

    @Test
    void pipingUnitCostNotesUomRoundTrip() throws Exception {
        InventoryPiping piping = mapper.readValue(
                "{\"unitCost\":45000.0,\"notes\":\"API 600\", \"uom\":\"Meters\"}", InventoryPiping.class);
        assertEquals(45000.0, piping.getUnitCost());
        assertEquals("API 600", piping.getNotes());
        assertEquals("Meters", piping.getUom());
    }
}
