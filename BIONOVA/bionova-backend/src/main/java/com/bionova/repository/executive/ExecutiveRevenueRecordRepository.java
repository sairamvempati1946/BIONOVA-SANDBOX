package com.bionova.repository.executive;

import com.bionova.entity.executive.ExecutiveRevenueRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExecutiveRevenueRecordRepository extends JpaRepository<ExecutiveRevenueRecord, Long> {
    boolean existsByUtrIgnoreCase(String utr);
    boolean existsByUtrIgnoreCaseAndIdNot(String utr, Long id);
    boolean existsByInvoiceCodeIgnoreCase(String invoiceCode);
    boolean existsByInvoiceCodeIgnoreCaseAndIdNot(String invoiceCode, Long id);
}
