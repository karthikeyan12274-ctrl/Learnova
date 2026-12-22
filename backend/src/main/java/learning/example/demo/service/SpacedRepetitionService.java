package learning.example.demo.service;

import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class SpacedRepetitionService {
    private static final BigDecimal MIN_EASE_FACTOR = new BigDecimal("1.30");

    public ScheduleResult schedule(BigDecimal currentEase, int currentIntervalDays, int currentRepetitions, int currentLapses, int quality, Instant now) {
        if (quality < 0 || quality > 5) {
            throw new IllegalArgumentException("Review quality must be between 0 and 5");
        }

        double ease = (currentEase == null ? new BigDecimal("2.50") : currentEase).doubleValue();
        int interval;
        int repetitions;
        int lapses = currentLapses;

        if (quality < 3) {
            repetitions = 0;
            interval = 1;
            lapses += 1;
        } else {
            if (currentRepetitions == 0) {
                interval = 1;
            } else if (currentRepetitions == 1) {
                interval = 6;
            } else {
                interval = (int) Math.max(1, Math.round(Math.max(1, currentIntervalDays) * ease));
            }
            repetitions = currentRepetitions + 1;
            int delta = 5 - quality;
            ease = ease + (0.1 - delta * (0.08 + delta * 0.02));
        }

        BigDecimal nextEase = BigDecimal.valueOf(ease)
                .setScale(2, RoundingMode.HALF_UP)
                .max(MIN_EASE_FACTOR);
        Instant nextReviewAt = now.plus(interval, ChronoUnit.DAYS);
        return new ScheduleResult(nextEase, interval, repetitions, lapses, nextReviewAt);
    }

    public record ScheduleResult(BigDecimal easeFactor, int intervalDays, int repetitions, int lapses, Instant nextReviewAt) {}
}
