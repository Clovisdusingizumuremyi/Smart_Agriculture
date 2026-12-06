package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface AgroInputRepository extends JpaRepository<AgroInput, Long> {
    List<AgroInput> findByOwnerIdInOrderByName(Collection<Long> ownerIds);
    List<AgroInput> findAllByOrderByName();
}
