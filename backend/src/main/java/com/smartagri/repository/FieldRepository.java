package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface FieldRepository extends JpaRepository<Field, Long> {
    List<Field> findByFarmIdInOrderByName(Collection<Long> farmIds);
    List<Field> findByFarmIdOrderByName(Long farmId);
    long countByFarmIdIn(Collection<Long> farmIds);
}
