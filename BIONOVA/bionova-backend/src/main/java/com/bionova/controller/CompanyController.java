package com.bionova.controller;

import com.bionova.entity.CompanyMaster;
import com.bionova.entity.StateMaster;
import com.bionova.repository.CompanyRepository;
import com.bionova.repository.StateRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CompanyController {

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private StateRepository stateRepository;

    @Autowired
    private com.bionova.service.MasterDataService masterDataService;



    @GetMapping("/companies")
    public List<CompanyMaster> getCompanies() {
        return masterDataService.getAllCompanies();
    }

    @GetMapping("/companies/{id}")
    public ResponseEntity<?> getCompanyById(@PathVariable Long id) {
        return companyRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    private static ResponseEntity<?> conflict(String message) {
        return ResponseEntity.status(409).body(java.util.Map.of("message", message));
    }

    private static synchronized String nextCompanyCode(java.util.List<CompanyMaster> all) {
        long max = 0;
        for (CompanyMaster c : all) {
            String code = c.getCoyCd();
            if (code == null) continue;
            var m = java.util.regex.Pattern.compile("(\\d+)$").matcher(code.trim());
            if (m.find()) {
                try { max = Math.max(max, Long.parseLong(m.group(1))); } catch (Exception ignored) {}
            }
        }
        return String.format("CMP-%03d", max + 1);
    }

    @PostMapping("/companies")
    public synchronized ResponseEntity<?> saveCompany(@RequestBody CompanyMaster company) {
        if (company.getPanNum() != null && !company.getPanNum().trim().isEmpty() && companyRepository.existsByPanNum(company.getPanNum())) {
            return conflict("Already Exists: PAN number already exists.");
        }
        if (company.getTanNum() != null && !company.getTanNum().trim().isEmpty() && companyRepository.existsByTanNum(company.getTanNum())) {
            return conflict("Already Exists: TAN number already exists.");
        }
        if (company.getGstNum() != null && !company.getGstNum().trim().isEmpty() && companyRepository.existsByGstNum(company.getGstNum())) {
            return conflict("Already Exists: GST number already exists.");
        }
        if (company.getCin() != null && !company.getCin().trim().isEmpty() && companyRepository.existsByCin(company.getCin())) {
            return conflict("Already Exists: CIN already exists.");
        }
        // Server assigns the company code authoritatively (DB max sequence).
        company.setCoyCd(nextCompanyCode(companyRepository.findAll()));

        if (company.getStId() != null) {
            stateRepository.findById(company.getStId()).ifPresent(state -> {
                company.setZnNm(state.getZnNm());
            });
        }

        if (company.getZnNm() == null || company.getZnNm().trim().isEmpty()) {
            company.setZnNm("SOUTH");
        }

        CompanyMaster saved = companyRepository.save(company);
        masterDataService.evictCompanyCache();
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/companies/{id}")
    public ResponseEntity<?> updateCompany(@PathVariable Long id, @RequestBody CompanyMaster details) {
        CompanyMaster company = companyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Company not found"));

        if (details.getCoyCd() != null && companyRepository.existsByCoyCdAndCoyIdNot(details.getCoyCd(), id)) {
            return conflict("Already Exists: Company code already exists.");
        }
        if (details.getPanNum() != null && companyRepository.existsByPanNumAndCoyIdNot(details.getPanNum(), id)) {
            return conflict("Already Exists: PAN number already exists.");
        }
        if (details.getTanNum() != null && companyRepository.existsByTanNumAndCoyIdNot(details.getTanNum(), id)) {
            return conflict("Already Exists: TAN number already exists.");
        }
        if (details.getGstNum() != null && !details.getGstNum().trim().isEmpty() && companyRepository.existsByGstNumAndCoyIdNot(details.getGstNum(), id)) {
            return conflict("Already Exists: GST number already exists.");
        }
        if (details.getCin() != null && companyRepository.existsByCinAndCoyIdNot(details.getCin(), id)) {
            return conflict("Already Exists: CIN already exists.");
        }

        // coyCd is immutable once issued.
        if (details.getCoyNm() != null) company.setCoyNm(details.getCoyNm());
        if (details.getPrntCoyId() != null) company.setPrntCoyId(details.getPrntCoyId());
        if (details.getEmail() != null) company.setEmail(details.getEmail());
        if (details.getGstNum() != null) company.setGstNum(details.getGstNum());
        if (details.getTanNum() != null) company.setTanNum(details.getTanNum());
        if (details.getPanNum() != null) company.setPanNum(details.getPanNum());
        if (details.getIncDt() != null) company.setIncDt(details.getIncDt());
        if (details.getCin() != null) company.setCin(details.getCin());
        if (details.getWebUrl() != null) company.setWebUrl(details.getWebUrl());
        if (details.getLogo() != null) company.setLogo(details.getLogo());
        if (details.getStr() != null) company.setStr(details.getStr());
        if (details.getCtVlg() != null) company.setCtVlg(details.getCtVlg());
        if (details.getDist() != null) company.setDist(details.getDist());
        if (details.getStId() != null) company.setStId(details.getStId());

        if (details.getStId() != null) {
            stateRepository.findById(details.getStId()).ifPresent(state -> {
                company.setZnNm(state.getZnNm());
            });
        } else {
            if (details.getZnNm() != null) company.setZnNm(details.getZnNm());
        }

        if (company.getZnNm() == null || company.getZnNm().trim().isEmpty()) {
            company.setZnNm("SOUTH");
        }

        if (details.getPin() != null) company.setPin(details.getPin());
        if (details.getWrkDaysPerWk() != null) company.setWrkDaysPerWk(details.getWrkDaysPerWk());
        if (details.getAddlRem() != null) company.setAddlRem(details.getAddlRem());
        if (details.getSts() != null) company.setSts(details.getSts());
        if (details.getFlatPlotDoor() != null) company.setFlatPlotDoor(details.getFlatPlotDoor());
        if (details.getLandMark() != null) company.setLandMark(details.getLandMark());
        CompanyMaster saved = companyRepository.save(company);
        masterDataService.evictCompanyCache();
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/companies/{id}")
    public ResponseEntity<?> deleteCompany(@PathVariable Long id) {
        companyRepository.deleteById(id);
        masterDataService.evictCompanyCache();
        return ResponseEntity.ok().build();
    }

    @GetMapping("/states")
    public List<StateMaster> getStates() {
        return stateRepository.findAll();
    }
}