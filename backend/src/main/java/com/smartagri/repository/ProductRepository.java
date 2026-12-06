package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);
    List<Product> findAllByOrderByCreatedAtDesc();
    List<Product> findByActiveTrueAndQuantityAvailableGreaterThanOrderByCreatedAtDesc(BigDecimal min);
    long countByFarmerIdAndActiveTrue(Long farmerId);
    long countByActiveTrue();
}
