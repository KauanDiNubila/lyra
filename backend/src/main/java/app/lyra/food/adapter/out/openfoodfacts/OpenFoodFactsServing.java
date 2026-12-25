package app.lyra.food.adapter.out.openfoodfacts;

import app.lyra.food.domain.Measure;
import app.lyra.food.domain.MeasurementUnit;
import app.lyra.shared.domain.InvalidInputException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class OpenFoodFactsServing {

    private static final Pattern WEIGHT = Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*(gm|gr|g|ml)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern COUNT = Pattern.compile(
            "(\\d+(?:[.,]\\d+)?)(\\s+e\\s+meia|\\s+e\\s+1/2|\\s+1/2)?\\s+(\\p{L}+(?:\\s+(?:de|da|do)\\s+\\p{L}+)?)",
            Pattern.CASE_INSENSITIVE);
    private static final Set<String> WEIGHT_WORDS = Set.of("g", "gm", "gr", "grs", "mg", "kg", "ml", "l");
    private static final BigDecimal HALF = new BigDecimal("0.5");
    private static final int MAX_LENGTH = 200;

    private OpenFoodFactsServing() {
    }

    static Optional<Measure> toMeasure(String serving, MeasurementUnit unit) {
        if (serving == null || serving.length() > MAX_LENGTH) {
            return Optional.empty();
        }
        Matcher weight = WEIGHT.matcher(serving);
        if (!weight.find() || !isInUnit(weight.group(2), unit)) {
            return Optional.empty();
        }
        Matcher count = COUNT.matcher(serving);
        while (count.find()) {
            String word = count.group(3).toLowerCase(Locale.ROOT);
            if (!WEIGHT_WORDS.contains(word.split(" ")[0])) {
                return build(number(weight.group(1)), countOf(count), word);
            }
        }
        return Optional.empty();
    }

    private static Optional<Measure> build(BigDecimal weight, BigDecimal count, String words) {
        if (count.signum() <= 0) {
            return Optional.empty();
        }
        String[] parts = words.split(" ", 2);
        String tail = parts.length > 1 ? " " + parts[1] : "";
        boolean plural = count.compareTo(BigDecimal.ONE) > 0;
        String singular = plural ? singular(parts[0]) : parts[0];
        String pluralName = plural ? parts[0] : plural(parts[0]);
        try {
            return Optional.of(new Measure(singular + tail, pluralName + tail, weight.divide(count, 10, RoundingMode.HALF_UP)));
        } catch (InvalidInputException unusable) {
            return Optional.empty();
        }
    }

    private static boolean isInUnit(String written, MeasurementUnit unit) {
        boolean milliliters = written.equalsIgnoreCase("ml");
        return milliliters == (unit == MeasurementUnit.MILLILITER);
    }

    private static BigDecimal countOf(Matcher count) {
        BigDecimal value = number(count.group(1));
        return count.group(2) == null ? value : value.add(HALF);
    }

    private static BigDecimal number(String text) {
        return new BigDecimal(text.replace(',', '.'));
    }

    private static String singular(String word) {
        if (word.endsWith("ões") || word.endsWith("ães")) {
            return word.substring(0, word.length() - 3) + "ão";
        }
        if (word.endsWith("res") || word.endsWith("zes")) {
            return word.substring(0, word.length() - 2);
        }
        return word.endsWith("s") ? word.substring(0, word.length() - 1) : word;
    }

    private static String plural(String word) {
        if (word.endsWith("ão")) {
            return word.substring(0, word.length() - 2) + "ões";
        }
        if (word.endsWith("r") || word.endsWith("z")) {
            return word + "es";
        }
        return word.endsWith("s") ? word : word + "s";
    }
}
