package app.lyra.food.application.port.out;

import app.lyra.food.domain.Barcode;
import app.lyra.food.domain.Product;

import java.util.Optional;

public interface ProductCatalog {

    Optional<Product> findByBarcode(Barcode barcode);
}
