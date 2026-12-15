package com.bionova.controller;

import com.bionova.entity.executive.*;
import com.bionova.repository.executive.*;
import com.bionova.service.PlantScopeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
@RequestMapping("/api/executive")
public class ExecutiveController {

    @Autowired
    private ExecutiveProjectPipelineRepository pipelineRepository;

    @Autowired
    private ExecutiveBudgetItemRepository budgetRepository;

    @Autowired
    private ExecutiveRevenueRecordRepository revenueRepository;

    @Autowired
    private ExecutiveComplianceRecordRepository complianceRepository;

    @Autowired
    private ExecutiveFundingSourceRepository fundingRepository;

    @Autowired
    private ExecutiveEscrowAccountRepository escrowRepository;

    @Autowired
    private ExecutiveAlertRepository alertRepository;

    @Autowired
    private PlantScopeService plantScopeService;

    /** Trailing numeric sequence of a business code (0 when none). */
    private static long trailingSequence(String value) {
        if (value == null) return 0L;
        var matcher = java.util.regex.Pattern.compile("(\\d+)$").matcher(value.trim());
        if (!matcher.find()) return 0L;
        try { return Long.parseLong(matcher.group(1)); } catch (Exception e) { return 0L; }
    }

    /**
     * Next server code PREFIX-YYYY-#### from the actual DB maximum (never
     * list-length based, never millis-based). Synchronized so concurrent
     * creates cannot mint the same number; callers assign it on POST.
     */
    private synchronized String nextCode(String prefix, List<String> existingCodes) {
        long max = existingCodes.stream().mapToLong(ExecutiveController::trailingSequence).max().orElse(0L);
        return String.format("%s-%d-%04d", prefix, java.time.LocalDate.now().getYear(), max + 1);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    // --- Cockpit & High Level KPIs ---
    @GetMapping("/cockpit-kpis")
    public ResponseEntity<Map<String, Object>> getCockpitKpis(@RequestParam(required = false) String plantLocation) {
        Map<String, Object> kpis = new HashMap<>();
        PlantScopeService.Scope scope = plantScopeService.resolveScope(plantLocation);

        List<ExecutiveProjectPipeline> projects = pipelineRepository.findAll().stream()
                .filter(p -> plantScopeService.isAnyPlantMatch(scope, p.getName(), p.getLocation()))
                .toList();
        double totalCapexApproved = projects.stream().mapToDouble(p -> p.getCapexApproved() != null ? p.getCapexApproved() : 0.0).sum();
        double totalCapexSpent = projects.stream().mapToDouble(p -> p.getCapexSpent() != null ? p.getCapexSpent() : 0.0).sum();
        long activeProjectsCount = projects.size();

        List<ExecutiveRevenueRecord> revenues = revenueRepository.findAll().stream()
                .filter(r -> plantScopeService.isPlantMatch(r.getPlant(), scope)).toList();
        double totalRevenue = revenues.stream().mapToDouble(r -> r.getAmount() != null ? r.getAmount() : 0.0).sum();

        List<ExecutiveBudgetItem> budgets = budgetRepository.findAll().stream()
                .filter(b -> plantScopeService.isPlantMatch(b.getPlant(), scope)).toList();
        double baselineTotal = budgets.stream().mapToDouble(b -> b.getBaselineBudget() != null ? b.getBaselineBudget() : 0.0).sum();
        double actualTotal = budgets.stream().mapToDouble(b -> b.getActualIncurred() != null ? b.getActualIncurred() : 0.0).sum();

        List<ExecutiveComplianceRecord> complianceList = complianceRepository.findAll().stream()
                .filter(c -> plantScopeService.isPlantMatch(c.getPlant(), scope)).toList();
        long activeCompliances = complianceList.size();

        List<ExecutiveAlert> activeAlerts = alertRepository.findAll().stream()
                .filter(a -> plantScopeService.isPlantMatch(a.getPlant(), scope))
                .filter(a -> "Active".equalsIgnoreCase(a.getStatus())).toList();

        kpis.put("totalCapexApprovedCr", totalCapexApproved);
        kpis.put("totalCapexSpentCr", totalCapexSpent);
        kpis.put("activeProjectsCount", activeProjectsCount);
        kpis.put("totalRevenueInr", totalRevenue);
        kpis.put("baselineBudgetCr", baselineTotal);
        kpis.put("actualBudgetCr", actualTotal);
        kpis.put("totalCompliances", activeCompliances);
        kpis.put("activeAlertsCount", activeAlerts.size());

        return ResponseEntity.ok(kpis);
    }

    // --- 1. Pipeline Projects ---
    @GetMapping("/pipeline")
    public List<ExecutiveProjectPipeline> getPipeline() {
        PlantScopeService.Scope scope = plantScopeService.resolveScope(null);
        return pipelineRepository.findAll().stream()
                .filter(project -> plantScopeService.isAnyPlantMatch(
                        scope, project.getName(), project.getLocation()))
                .toList();
    }

    private void assertPipelineNotDuplicate(String name, String projectCode, Long excludeId) {
        String cleanName = name == null ? "" : name.trim();
        String cleanCode = projectCode == null ? "" : projectCode.trim();
        boolean dupName = !cleanName.isEmpty() && (excludeId == null
                ? pipelineRepository.existsByNameIgnoreCase(cleanName)
                : pipelineRepository.existsByNameIgnoreCaseAndIdNot(cleanName, excludeId));
        if (dupName) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Already Exists: a project with this name is already in the Expansion Pipeline.");
        }
        boolean dupCode = !cleanCode.isEmpty() && (excludeId == null
                ? pipelineRepository.existsByProjectCodeIgnoreCase(cleanCode)
                : pipelineRepository.existsByProjectCodeIgnoreCaseAndIdNot(cleanCode, excludeId));
        if (dupCode) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Already Exists: a project with this Project Code is already in the Expansion Pipeline.");
        }
    }

    @PostMapping("/pipeline")
    public ResponseEntity<ExecutiveProjectPipeline> createProject(@RequestBody ExecutiveProjectPipeline project) {
        project.setId(null);
        if (project.getProjectCode() == null || project.getProjectCode().isEmpty()) {
            project.setProjectCode(nextCode("EXP", pipelineRepository.findAll().stream().map(ExecutiveProjectPipeline::getProjectCode).toList()));
        }
        assertPipelineNotDuplicate(project.getName(), project.getProjectCode(), null);
        return ResponseEntity.ok(pipelineRepository.save(project));
    }

    @PutMapping("/pipeline/{id}")
    public ResponseEntity<ExecutiveProjectPipeline> updateProject(@PathVariable Long id, @RequestBody ExecutiveProjectPipeline updated) {
        assertPipelineNotDuplicate(updated.getName(),
                updated.getProjectCode() != null && !updated.getProjectCode().isBlank() ? updated.getProjectCode() : null, id);
        return pipelineRepository.findById(id).map(p -> {
            if (updated.getProjectCode() != null && !updated.getProjectCode().isBlank()) {
                p.setProjectCode(updated.getProjectCode());
            }
            p.setName(updated.getName());
            p.setType(updated.getType());
            p.setLocation(updated.getLocation());
            p.setCapacity(updated.getCapacity());
            p.setStage(updated.getStage());
            p.setTargetCommissioning(updated.getTargetCommissioning());
            p.setStartDate(updated.getStartDate());
            p.setCompletionPct(updated.getCompletionPct());
            p.setCapexApproved(updated.getCapexApproved());
            p.setCapexSpent(updated.getCapexSpent());
            p.setLeadPM(updated.getLeadPM());
            p.setStatus(updated.getStatus());
            p.setUpcomingMilestone(updated.getUpcomingMilestone());
            return ResponseEntity.ok(pipelineRepository.save(p));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/pipeline/{id}")
    public ResponseEntity<Void> deleteProject(@PathVariable Long id) {
        if (!pipelineRepository.existsById(id)) return ResponseEntity.notFound().build();
        pipelineRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 2. Budget Items & Cost Centers ---
    @GetMapping("/budget")
    public List<ExecutiveBudgetItem> getBudgetItems() {
        return budgetRepository.findAll();
    }

    private void assertBudgetNotDuplicate(String name, String plant, String costCenterCode, Long excludeId) {
        String cleanName = name == null ? "" : name.trim();
        String cleanPlant = plant == null ? "" : plant.trim();
        String cleanCode = costCenterCode == null ? "" : costCenterCode.trim();
        boolean dupNamePlant = !cleanName.isEmpty() && (excludeId == null
                ? budgetRepository.existsByNameIgnoreCaseAndPlantIgnoreCase(cleanName, cleanPlant)
                : budgetRepository.existsByNameIgnoreCaseAndPlantIgnoreCaseAndIdNot(cleanName, cleanPlant, excludeId));
        if (dupNamePlant) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Already Exists: this cost center is already registered for the selected plant.");
        }
        boolean dupCode = !cleanCode.isEmpty() && (excludeId == null
                ? budgetRepository.existsByCostCenterCodeIgnoreCase(cleanCode)
                : budgetRepository.existsByCostCenterCodeIgnoreCaseAndIdNot(cleanCode, excludeId));
        if (dupCode) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Already Exists: a cost center with this Cost Center Code already exists.");
        }
    }

    @PostMapping("/budget")
    public ResponseEntity<ExecutiveBudgetItem> createBudgetItem(@RequestBody ExecutiveBudgetItem item) {
        item.setId(null);
        if (item.getCostCenterCode() == null || item.getCostCenterCode().isEmpty()) {
            item.setCostCenterCode(nextCode("CC", budgetRepository.findAll().stream().map(ExecutiveBudgetItem::getCostCenterCode).toList()));
        }
        assertBudgetNotDuplicate(item.getName(), item.getPlant(), item.getCostCenterCode(), null);
        return ResponseEntity.ok(budgetRepository.save(item));
    }

    @PutMapping("/budget/{id}")
    public ResponseEntity<ExecutiveBudgetItem> updateBudgetItem(@PathVariable Long id, @RequestBody ExecutiveBudgetItem updated) {
        assertBudgetNotDuplicate(updated.getName(), updated.getPlant(),
                updated.getCostCenterCode() != null && !updated.getCostCenterCode().isBlank() ? updated.getCostCenterCode() : null, id);
        return budgetRepository.findById(id).map(b -> {
            if (updated.getCostCenterCode() != null && !updated.getCostCenterCode().isBlank()) {
                b.setCostCenterCode(updated.getCostCenterCode());
            }
            b.setName(updated.getName());
            b.setNature(updated.getNature());
            b.setPlant(updated.getPlant());
            b.setBaselineBudget(updated.getBaselineBudget());
            b.setActualIncurred(updated.getActualIncurred());
            b.setCommittedPO(updated.getCommittedPO());
            b.setLeadDept(updated.getLeadDept());
            b.setNotes(updated.getNotes());
            return ResponseEntity.ok(budgetRepository.save(b));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/budget/{id}")
    public ResponseEntity<Void> deleteBudgetItem(@PathVariable Long id) {
        if (!budgetRepository.existsById(id)) return ResponseEntity.notFound().build();
        budgetRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 3. Revenue Records ---
    @GetMapping("/revenue")
    public List<ExecutiveRevenueRecord> getRevenue() {
        return revenueRepository.findAll();
    }

    private static String normRevText(String v) {
        return v == null ? "" : v.trim().toLowerCase();
    }

    private static String normRevDate(String v) {
        if (v == null) return "";
        String s = v.trim();
        if (s.matches("\\d{2}-\\d{2}-\\d{4}")) {
            return s.substring(6) + "-" + s.substring(3, 5) + "-" + s.substring(0, 2);
        }
        return s.length() > 10 ? s.substring(0, 10) : s;
    }

    private void assertRevenueNotDuplicate(String utr, String invoiceCode, String offtaker,
                                           String stream, String plant, String invoiceDate, Long excludeId) {
        String cleanUtr = utr == null ? "" : utr.trim();
        String cleanCode = invoiceCode == null ? "" : invoiceCode.trim();
        boolean dupUtr = !cleanUtr.isEmpty() && (excludeId == null
                ? revenueRepository.existsByUtrIgnoreCase(cleanUtr)
                : revenueRepository.existsByUtrIgnoreCaseAndIdNot(cleanUtr, excludeId));
        if (dupUtr) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Already Exists: an invoice with this UTR reference already exists.");
        }
        boolean dupCode = !cleanCode.isEmpty() && (excludeId == null
                ? revenueRepository.existsByInvoiceCodeIgnoreCase(cleanCode)
                : revenueRepository.existsByInvoiceCodeIgnoreCaseAndIdNot(cleanCode, excludeId));
        if (dupCode) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Already Exists: an invoice with this Invoice ID already exists.");
        }
        // Duplicate combination: Offtaker + Revenue Stream + Plant Facility + Invoice Date.
        // Compared normalized (trim/case, DD-MM-YYYY vs ISO dates) so legacy rows
        // stored in either date format still match; only counts when all four
        // fields are present.
        String nOfftaker = normRevText(offtaker);
        String nStream = normRevText(stream);
        String nPlant = normRevText(plant);
        String nDate = normRevDate(invoiceDate);
        if (!nOfftaker.isEmpty() && !nStream.isEmpty() && !nPlant.isEmpty() && !nDate.isEmpty()) {
            boolean dupCombo = revenueRepository.findAll().stream()
                    .filter(r -> excludeId == null || !excludeId.equals(r.getId()))
                    .anyMatch(r -> normRevText(r.getOfftaker()).equals(nOfftaker)
                            && normRevText(r.getStream()).equals(nStream)
                            && normRevText(r.getPlant()).equals(nPlant)
                            && normRevDate(r.getInvoiceDate()).equals(nDate));
            if (dupCombo) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Already Exists: Duplicate entry warning: a revenue record with the same Offtaker, Revenue Stream, Plant Facility and Invoice Date already exists.");
            }
        }
    }

    @PostMapping("/revenue")
    public ResponseEntity<ExecutiveRevenueRecord> createRevenue(@RequestBody ExecutiveRevenueRecord rev) {
        rev.setId(null);
        if (rev.getInvoiceCode() == null || rev.getInvoiceCode().isEmpty()) {
            rev.setInvoiceCode(nextCode("REV", revenueRepository.findAll().stream().map(ExecutiveRevenueRecord::getInvoiceCode).toList()));
        }
        assertRevenueNotDuplicate(rev.getUtr(), rev.getInvoiceCode(), rev.getOfftaker(), rev.getStream(), rev.getPlant(), rev.getInvoiceDate(), null);
        return ResponseEntity.ok(revenueRepository.save(rev));
    }

    @PutMapping("/revenue/{id}")
    public ResponseEntity<ExecutiveRevenueRecord> updateRevenue(@PathVariable Long id, @RequestBody ExecutiveRevenueRecord updated) {
        assertRevenueNotDuplicate(updated.getUtr(), null, updated.getOfftaker(), updated.getStream(), updated.getPlant(), updated.getInvoiceDate(), id);
        return revenueRepository.findById(id).map(r -> {
            r.setStream(updated.getStream());
            r.setOfftaker(updated.getOfftaker());
            r.setVolume(updated.getVolume());
            r.setUnitRate(updated.getUnitRate());
            r.setAmount(updated.getAmount());
            r.setInvoiceDate(updated.getInvoiceDate());
            r.setDueDate(updated.getDueDate());
            r.setPaymentStatus(updated.getPaymentStatus());
            r.setUtr(updated.getUtr());
            r.setPlant(updated.getPlant());
            return ResponseEntity.ok(revenueRepository.save(r));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/revenue/{id}")
    public ResponseEntity<Void> deleteRevenue(@PathVariable Long id) {
        if (!revenueRepository.existsById(id)) return ResponseEntity.notFound().build();
        revenueRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 4. Compliance & ESG ---
    @GetMapping("/compliance")
    public List<ExecutiveComplianceRecord> getCompliance() {
        return complianceRepository.findAll();
    }

    @PostMapping("/compliance")
    public ResponseEntity<ExecutiveComplianceRecord> createCompliance(@RequestBody ExecutiveComplianceRecord comp) {
        comp.setId(null);
        if (!isBlank(comp.getLicenseNo()) && complianceRepository.existsByLicenseNoIgnoreCase(comp.getLicenseNo().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Already Exists: a compliance record with this License Number already exists.");
        }
        comp.setComplianceCode(nextCode("COMP", complianceRepository.findAll().stream().map(ExecutiveComplianceRecord::getComplianceCode).toList()));
        return ResponseEntity.ok(complianceRepository.save(comp));
    }

    @PutMapping("/compliance/{id}")
    public ResponseEntity<ExecutiveComplianceRecord> updateCompliance(@PathVariable Long id, @RequestBody ExecutiveComplianceRecord updated) {
        if (!isBlank(updated.getLicenseNo())
                && complianceRepository.existsByLicenseNoIgnoreCaseAndIdNot(updated.getLicenseNo().trim(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Already Exists: a compliance record with this License Number already exists.");
        }
        return complianceRepository.findById(id).map(c -> {
            if (updated.getTitle() != null) c.setTitle(updated.getTitle());
            if (updated.getAuthority() != null) c.setAuthority(updated.getAuthority());
            if (updated.getPlant() != null) c.setPlant(updated.getPlant());
            if (updated.getCategory() != null) c.setCategory(updated.getCategory());
            if (updated.getLicenseNo() != null) c.setLicenseNo(updated.getLicenseNo());
            if (updated.getIssueDate() != null) c.setIssueDate(updated.getIssueDate());
            if (updated.getExpiryDate() != null) c.setExpiryDate(updated.getExpiryDate());
            if (updated.getEsgPillar() != null) c.setEsgPillar(updated.getEsgPillar());
            if (updated.getRiskLevel() != null) c.setRiskLevel(updated.getRiskLevel());
            if (updated.getStatus() != null) c.setStatus(updated.getStatus());
            if (updated.getOfficer() != null) c.setOfficer(updated.getOfficer());
            if (updated.getAuditScore() != null) c.setAuditScore(updated.getAuditScore());
            return ResponseEntity.ok(complianceRepository.save(c));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/compliance/{id}")
    public ResponseEntity<Void> deleteCompliance(@PathVariable Long id) {
        if (!complianceRepository.existsById(id)) return ResponseEntity.notFound().build();
        complianceRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 5. Treasury & Funding Sources ---
    @GetMapping("/treasury")
    public List<ExecutiveFundingSource> getFundingSources() {
        return fundingRepository.findAll();
    }

    @PostMapping("/treasury")
    public ResponseEntity<ExecutiveFundingSource> createFundingSource(@RequestBody ExecutiveFundingSource src) {
        src.setId(null);
        src.setFacilityCode(nextCode("TR", fundingRepository.findAll().stream().map(ExecutiveFundingSource::getFacilityCode).toList()));
        return ResponseEntity.ok(fundingRepository.save(src));
    }

    @PutMapping("/treasury/{id}")
    public ResponseEntity<ExecutiveFundingSource> updateFundingSource(@PathVariable Long id, @RequestBody ExecutiveFundingSource updated) {
        return fundingRepository.findById(id).map(f -> {
            if (updated.getName() != null) f.setName(updated.getName());
            if (updated.getType() != null) f.setType(updated.getType());
            if (updated.getInstitution() != null) f.setInstitution(updated.getInstitution());
            if (updated.getSanctioned() != null) f.setSanctioned(updated.getSanctioned());
            if (updated.getReceived() != null) f.setReceived(updated.getReceived());
            if (updated.getOutstanding() != null) f.setOutstanding(updated.getOutstanding());
            if (updated.getInterestRate() != null) f.setInterestRate(updated.getInterestRate());
            if (updated.getTenor() != null) f.setTenor(updated.getTenor());
            if (updated.getTarget() != null) f.setTarget(updated.getTarget());
            if (updated.getStatus() != null) f.setStatus(updated.getStatus());
            return ResponseEntity.ok(fundingRepository.save(f));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/treasury/{id}")
    public ResponseEntity<Void> deleteFundingSource(@PathVariable Long id) {
        if (!fundingRepository.existsById(id)) return ResponseEntity.notFound().build();
        fundingRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 6. Escrow Accounts ---
    @GetMapping("/escrow")
    public List<ExecutiveEscrowAccount> getEscrowAccounts() {
        return escrowRepository.findAll();
    }

    @PostMapping("/escrow")
    public ResponseEntity<ExecutiveEscrowAccount> createEscrowAccount(@RequestBody ExecutiveEscrowAccount esc) {
        esc.setId(null);
        esc.setEscrowCode(nextCode("ESC", escrowRepository.findAll().stream().map(ExecutiveEscrowAccount::getEscrowCode).toList()));
        return ResponseEntity.ok(escrowRepository.save(esc));
    }

    @PutMapping("/escrow/{id}")
    public ResponseEntity<ExecutiveEscrowAccount> updateEscrowAccount(@PathVariable Long id, @RequestBody ExecutiveEscrowAccount updated) {
        return escrowRepository.findById(id).map(e -> {
            if (updated.getAccountNo() != null) e.setAccountNo(updated.getAccountNo());
            if (updated.getTitle() != null) e.setTitle(updated.getTitle());
            if (updated.getCustodian() != null) e.setCustodian(updated.getCustodian());
            if (updated.getPlant() != null) e.setPlant(updated.getPlant());
            if (updated.getCategory() != null) e.setCategory(updated.getCategory());
            if (updated.getInflow() != null) e.setInflow(updated.getInflow());
            if (updated.getOutflow() != null) e.setOutflow(updated.getOutflow());
            if (updated.getBalance() != null) e.setBalance(updated.getBalance());
            if (updated.getDsraRequirement() != null) e.setDsraRequirement(updated.getDsraRequirement());
            if (updated.getCovenantStatus() != null) e.setCovenantStatus(updated.getCovenantStatus());
            if (updated.getLastAuditDate() != null) e.setLastAuditDate(updated.getLastAuditDate());
            if (updated.getSignatory() != null) e.setSignatory(updated.getSignatory());
            return ResponseEntity.ok(escrowRepository.save(e));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/escrow/{id}")
    public ResponseEntity<Void> deleteEscrowAccount(@PathVariable Long id) {
        if (!escrowRepository.existsById(id)) return ResponseEntity.notFound().build();
        escrowRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // --- 7. Executive Alerts ---
    @GetMapping("/alerts")
    public List<ExecutiveAlert> getAlerts() {
        return alertRepository.findAll();
    }

    @PostMapping("/alerts")
    public ResponseEntity<ExecutiveAlert> createAlert(@RequestBody ExecutiveAlert alert) {
        alert.setId(null);
        alert.setAlertCode(nextCode("ALT", alertRepository.findAll().stream().map(ExecutiveAlert::getAlertCode).toList()));
        if (alert.getStatus() == null) alert.setStatus("Active");
        return ResponseEntity.ok(alertRepository.save(alert));
    }

    @PutMapping("/alerts/{id}")
    public ResponseEntity<ExecutiveAlert> updateAlert(@PathVariable Long id, @RequestBody ExecutiveAlert updated) {
        return alertRepository.findById(id).map(a -> {
            if (updated.getTitle() != null) a.setTitle(updated.getTitle());
            if (updated.getCategory() != null) a.setCategory(updated.getCategory());
            if (updated.getSeverity() != null) a.setSeverity(updated.getSeverity());
            if (updated.getPlant() != null) a.setPlant(updated.getPlant());
            if (updated.getTriggerDetail() != null) a.setTriggerDetail(updated.getTriggerDetail());
            if (updated.getMetric() != null) a.setMetric(updated.getMetric());
            if (updated.getAction() != null) a.setAction(updated.getAction());
            if (updated.getTimestamp() != null) a.setTimestamp(updated.getTimestamp());
            if (updated.getStatus() != null) a.setStatus(updated.getStatus());
            return ResponseEntity.ok(alertRepository.save(a));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/alerts/{id}/resolve")
    public ResponseEntity<ExecutiveAlert> resolveAlert(@PathVariable Long id) {
        return alertRepository.findById(id).map(a -> {
            a.setStatus("Resolved");
            return ResponseEntity.ok(alertRepository.save(a));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/alerts/{id}")
    public ResponseEntity<Void> deleteAlert(@PathVariable Long id) {
        if (!alertRepository.existsById(id)) return ResponseEntity.notFound().build();
        alertRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}

