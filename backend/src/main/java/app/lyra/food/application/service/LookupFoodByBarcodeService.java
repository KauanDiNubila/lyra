package app.lyra.food.application.service;

import app.lyra.food.application.port.in.LookupFoodByBarcodeUseCase;
import app.lyra.food.application.port.out.FoodRepository;
import app.lyra.food.application.port.out.ProductCatalog;
import app.lyra.food.domain.Barcode;
import app.lyra.food.domain.Food;
import app.lyra.food.domain.Product;
import app.lyra.food.domain.ProductNotFoundException;
import app.lyra.shared.domain.ServiceUnavailableException;
import app.lyra.shared.domain.UserId;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
class LookupFoodByBarcodeService implements LookupFoodByBarcodeUseCase {

    private final FoodRepository foodRepository;
    private final ProductCatalog productCatalog;

    @Override
    public Food lookup(UserId userId, String code) {
        Barcode barcode = new Barcode(code);
        return foodRepository.findByBarcode(barcode)
                .map(stored -> addMissingMeasures(userId, barcode, stored))
                .orElseGet(() -> fetchAndStore(barcode));
    }

    private Food addMissingMeasures(UserId userId, Barcode barcode, Food stored) {
        if (!foodRepository.findMeasures(userId, List.of(stored.getId())).isEmpty()) {
            return stored;
        }
        try {
            productCatalog.findByBarcode(barcode).ifPresent(product -> foodRepository.saveProductMeasures(stored, product.measures()));
        } catch (ServiceUnavailableException | ProductNotFoundException unavailable) {
            log.warn("The measures of the stored product {} could not be refreshed", barcode, unavailable);
        }
        return stored;
    }

    private Food fetchAndStore(Barcode barcode) {
        Product product = productCatalog.findByBarcode(barcode).orElseThrow(() -> ProductNotFoundException.missing(barcode));
        return foodRepository.saveProduct(barcode, product);
    }
}
