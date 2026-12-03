package com.bionova.controller;

import com.bionova.dto.ProjectDashboardResponse;
import com.bionova.service.ModulesSummaryService;
import com.bionova.service.ProjectDashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class ProjectDashboardController {

    @Autowired
    private ProjectDashboardService projectDashboardService;

    @Autowired
    private ModulesSummaryService modulesSummaryService;

    @GetMapping("/project-manager-metrics")
    public ResponseEntity<ProjectDashboardResponse> getProjectManagerMetrics() {
        ProjectDashboardResponse response = projectDashboardService.getProjectManagerMetrics();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/modules-summary")
    public ResponseEntity<Map<String, Object>> getModulesSummary(
            @RequestParam(required = false) String scope,
            @RequestParam(required = false) String plantLocation
    ) {
        return ResponseEntity.ok(modulesSummaryService.getModulesSummary(scope, plantLocation));
    }
}
