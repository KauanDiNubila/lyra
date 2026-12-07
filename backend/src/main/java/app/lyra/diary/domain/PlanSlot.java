package app.lyra.diary.domain;

import java.util.List;
import java.util.UUID;

public record PlanSlot(UUID foodId, List<Alternative> alternatives) {

    public PlanSlot {
        alternatives = List.copyOf(alternatives);
    }
}
