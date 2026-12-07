package com.smartagri;

import com.smartagri.service.FinanceServiceTestAccess;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Unit test: Rwanda agricultural season mapping (A: Sep-Jan, B: Feb-Jun, C: Jul-Aug). */
class FinanceSeasonTest {
    @Test
    void mapsMonthsToSeasons() {
        assertEquals("2026A", FinanceServiceTestAccess.season(LocalDate.of(2026, 9, 1)));
        assertEquals("2026A", FinanceServiceTestAccess.season(LocalDate.of(2027, 1, 15)));
        assertEquals("2027B", FinanceServiceTestAccess.season(LocalDate.of(2027, 2, 1)));
        assertEquals("2027B", FinanceServiceTestAccess.season(LocalDate.of(2027, 6, 30)));
        assertEquals("2027C", FinanceServiceTestAccess.season(LocalDate.of(2027, 8, 10)));
    }
}
