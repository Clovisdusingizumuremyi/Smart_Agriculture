package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface InputApplicationRepository extends JpaRepository<InputApplication, Long> {
    List<InputApplication> findByFieldFarmIdInOrderByApplicationDateDesc(Collection<Long> farmIds);
    List<InputApplication> findAllByOrderByApplicationDateDesc();
    List<InputApplication> findByPlantingIdOrderByApplicationDateAsc(Long plantingId);
}
