package app.lyra.diary.domain;

import java.math.BigDecimal;
import java.math.MathContext;

public record Macros(BigDecimal kcal, BigDecimal protein, BigDecimal carbohydrate, BigDecimal fat) {

    public static final Macros ZERO = new Macros(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO);

    public Macros plus(Macros other) {
        return new Macros(
                kcal.add(other.kcal),
                protein.add(other.protein),
                carbohydrate.add(other.carbohydrate),
                fat.add(other.fat));
    }

    public Macros minus(Macros other) {
        return new Macros(
                kcal.subtract(other.kcal),
                protein.subtract(other.protein),
                carbohydrate.subtract(other.carbohydrate),
                fat.subtract(other.fat));
    }

    public Macros dividedBy(int divisor) {
        BigDecimal by = BigDecimal.valueOf(divisor);
        return new Macros(
                kcal.divide(by, MathContext.DECIMAL128),
                protein.divide(by, MathContext.DECIMAL128),
                carbohydrate.divide(by, MathContext.DECIMAL128),
                fat.divide(by, MathContext.DECIMAL128));
    }
}
