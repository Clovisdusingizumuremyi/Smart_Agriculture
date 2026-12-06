package com.smartagri.service;

import java.time.LocalDate;

/** Exposes package-private helpers to tests. */
public final class FinanceServiceTestAccess {
    private FinanceServiceTestAccess() {}
    public static String season(LocalDate d) { return FinanceService.season(d); }
}
