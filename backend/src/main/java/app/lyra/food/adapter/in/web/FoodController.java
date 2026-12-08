package app.lyra.food.adapter.in.web;

import app.lyra.food.application.port.in.AddMeasureUseCase;
import app.lyra.food.application.port.in.CreateCustomFoodUseCase;
import app.lyra.food.application.port.in.FindMeasuresUseCase;
import app.lyra.food.application.port.in.LookupFoodByBarcodeUseCase;
import app.lyra.food.application.port.in.RemoveMeasureUseCase;
import app.lyra.food.application.port.in.SearchFoodsUseCase;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.HouseholdMeasure;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/foods")
@RequiredArgsConstructor
class FoodController {

    private final SearchFoodsUseCase searchFoods;
    private final CreateCustomFoodUseCase createCustomFood;
    private final LookupFoodByBarcodeUseCase lookupByBarcode;
    private final FindMeasuresUseCase findMeasures;
    private final AddMeasureUseCase addMeasure;
    private final RemoveMeasureUseCase removeMeasure;

    @GetMapping
    List<FoodResponse> search(UserId userId, @RequestParam String query) {
        return withMeasures(userId, searchFoods.search(userId, query));
    }

    @GetMapping("/barcode/{code}")
    FoodResponse findByBarcode(UserId userId, @PathVariable String code) {
        return withMeasures(userId, List.of(lookupByBarcode.lookup(userId, code))).getFirst();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    FoodResponse create(UserId userId, @RequestBody CreateFoodRequest request) {
        return FoodResponse.from(createCustomFood.create(userId,
                request.name(), request.toReferenceAmount(), request.toNutrients()), List.of());
    }

    @GetMapping("/{foodId}/measures")
    List<MeasureResponse> measures(UserId userId, @PathVariable UUID foodId) {
        return findMeasures.findMeasures(userId, List.of(foodId)).getOrDefault(foodId, List.of()).stream()
                .map(MeasureResponse::from)
                .toList();
    }

    @PostMapping("/{foodId}/measures")
    @ResponseStatus(HttpStatus.CREATED)
    MeasureResponse addMeasure(UserId userId, @PathVariable UUID foodId, @RequestBody MeasureRequest request) {
        return MeasureResponse.from(addMeasure.add(userId, foodId, request.toDomain()));
    }

    @DeleteMapping("/{foodId}/measures/{measureId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeMeasure(UserId userId, @PathVariable UUID foodId, @PathVariable UUID measureId) {
        removeMeasure.remove(userId, foodId, measureId);
    }

    private List<FoodResponse> withMeasures(UserId userId, List<Food> foods) {
        Map<UUID, List<HouseholdMeasure>> measures = findMeasures.findMeasures(userId, foods.stream().map(Food::getId).toList());
        return foods.stream().map(food -> FoodResponse.from(food, measures.getOrDefault(food.getId(), List.of()))).toList();
    }
}
