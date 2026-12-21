package app.lyra.plan.adapter.in.web;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

record PlanResponse(UUID id, String name, boolean active, LocalDate startsOn, LocalDate endsOn, TargetsJson targets,
                    List<PlanMealResponse> meals) {

    record PlanMealResponse(String name, LocalTime time, List<PlanItemResponse> items, String notes) {
    }

    record PlanItemResponse(UUID foodId, String foodName, QuantityJson quantity, MeasureJson measure,
                            List<PlanAlternativeResponse> alternatives, QuantityJson referenceAmount, NutrientsJson nutrients) {
    }

    record PlanAlternativeResponse(UUID foodId, String foodName, QuantityJson quantity, MeasureJson measure,
                                   QuantityJson referenceAmount, NutrientsJson nutrients) {
    }
}
