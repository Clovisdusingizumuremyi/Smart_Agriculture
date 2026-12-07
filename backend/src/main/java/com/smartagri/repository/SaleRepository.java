package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface SaleRepository extends JpaRepository<Sale, Long> {
    List<Sale> findByFarmerIdOrderBySaleDateDesc(Long farmerId);
    List<Sale> findAllByOrderBySaleDateDesc();
    /** Sales of a crop: linked directly to the planting, or sold from a product made from its harvest. */
    @Query("select s from Sale s left join s.planting sp left join s.product p left join p.harvest h left join h.planting hp where sp.id = :pid or hp.id = :pid order by s.saleDate")
    List<Sale> findForPlanting(@Param("pid") Long plantingId);
}
