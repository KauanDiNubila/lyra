package app.lyra.plan.domain;

import app.lyra.shared.domain.InvalidInputException;

import java.time.LocalDate;

public record PlanPeriod(LocalDate startsOn, LocalDate endsOn) {

    public PlanPeriod {
        if (startsOn == null) {
            throw new InvalidInputException("A plan period needs a start date");
        }
        if (endsOn != null && endsOn.isBefore(startsOn)) {
            throw new InvalidInputException("A plan period cannot end before it starts");
        }
    }

    public boolean covers(LocalDate date) {
        return !date.isBefore(startsOn) && (endsOn == null || !date.isAfter(endsOn));
    }
}
