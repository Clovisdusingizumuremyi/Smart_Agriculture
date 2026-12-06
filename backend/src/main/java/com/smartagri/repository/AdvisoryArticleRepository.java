package com.smartagri.repository;

import com.smartagri.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public interface AdvisoryArticleRepository extends JpaRepository<AdvisoryArticle, Long> {
    List<AdvisoryArticle> findAllByOrderByCreatedAtDesc();
    List<AdvisoryArticle> findByPublishedTrueOrderByCreatedAtDesc();
}
