package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface DiseaseReportRepository extends JpaRepository<DiseaseReport, Long> {
    List<DiseaseReport> findByFieldFarmIdInOrderByCreatedAtDesc(Collection<Long> farmIds);
    List<DiseaseReport> findAllByOrderByCreatedAtDesc();
    long countByStatusNot(Enums.ReportStatus status);
    long countByStatusNotAndFieldFarmIdIn(Enums.ReportStatus status, Collection<Long> farmIds);
}
