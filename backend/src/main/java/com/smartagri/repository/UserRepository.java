package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<User> findByRoleAndActiveTrueOrderByFullName(Enums.Role role);
    List<User> findByRoleOrderByFullName(Enums.Role role);
    long countByRole(Enums.Role role);
    Optional<User> findFirstByPhone(String phone);
    boolean existsByPhone(String phone);
    long countByRoleAndActiveTrue(Enums.Role role);
}
