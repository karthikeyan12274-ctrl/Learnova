package learning.example.demo.service;

import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.junit.jupiter.api.Assertions.*;

class SpacedRepetitionServiceTest {
    private final SpacedRepetitionService service = new SpacedRepetitionService();
    private final Instant base = Instant.parse("2026-12-21T10:00:00Z");

    @Test void schedulesFirstSuccessfulReviewForOneDay() {
        var result = service.schedule(new BigDecimal("2.50"), 0, 0, 0, 4, base);
        assertEquals(1, result.intervalDays());
        assertEquals(1, result.repetitions());
        assertEquals(0, result.lapses());
        assertEquals(base.plus(1, ChronoUnit.DAYS), result.nextReviewAt());
        assertEquals(new BigDecimal("2.50"), result.easeFactor());
    }

    @Test void schedulesSecondSuccessfulReviewForSixDays() {
        var result = service.schedule(new BigDecimal("2.50"), 1, 1, 0, 5, base);
        assertEquals(6, result.intervalDays());
        assertEquals(2, result.repetitions());
        assertEquals(new BigDecimal("2.60"), result.easeFactor());
    }

    @Test void multipliesIntervalByEaseOnSubsequentPass() {
        var result = service.schedule(new BigDecimal("2.60"), 6, 2, 0, 4, base);
        assertEquals(16, result.intervalDays());
        assertEquals(3, result.repetitions());
        assertEquals(base.plus(16, ChronoUnit.DAYS), result.nextReviewAt());
    }

    @Test void resetsRepetitionsAndIncrementsLapsesWhenForgotten() {
        var result = service.schedule(new BigDecimal("2.20"), 12, 3, 1, 1, base);
        assertEquals(1, result.intervalDays());
        assertEquals(0, result.repetitions());
        assertEquals(2, result.lapses());
        assertEquals(new BigDecimal("2.20"), result.easeFactor());
    }

    @Test void clampsEaseFactorAtMinimumOnePointThree() {
        var result = service.schedule(new BigDecimal("1.35"), 6, 2, 0, 3, base);
        assertEquals(new BigDecimal("1.30"), result.easeFactor());
    }

    @Test void rejectsOutOfRangeQuality() {
        assertThrows(IllegalArgumentException.class,
                () -> service.schedule(new BigDecimal("2.50"), 0, 0, 0, 6, base));
        assertThrows(IllegalArgumentException.class,
                () -> service.schedule(new BigDecimal("2.50"), 0, 0, 0, -1, base));
    }
}
