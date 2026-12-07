package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface DiseasePredictionRepository extends JpaRepository<DiseasePrediction, Long> {
    List<DiseasePrediction> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<DiseasePrediction> findAllByOrderByCreatedAtDesc();
    long countByUserIdAndCreatedAtAfter(Long userId, LocalDateTime after);
}
