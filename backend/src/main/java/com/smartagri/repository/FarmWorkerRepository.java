package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface FarmWorkerRepository extends JpaRepository<FarmWorker, Long> {
    List<FarmWorker> findByFarmIdOrderByCreatedAtDesc(Long farmId);
    boolean existsByFarmIdAndWorkerId(Long farmId, Long workerId);
    boolean existsByFarmIdAndWorkerIdAndActiveTrue(Long farmId, Long workerId);
    @Query("select fw.farm.id from FarmWorker fw where fw.worker.id = :uid and fw.active = true")
    List<Long> farmIdsForWorker(@Param("uid") Long uid);
}
