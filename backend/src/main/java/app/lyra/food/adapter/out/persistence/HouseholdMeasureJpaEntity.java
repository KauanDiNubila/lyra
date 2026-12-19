package app.lyra.food.adapter.out.persistence;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "household_measure")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class HouseholdMeasureJpaEntity {

    @Id
    private UUID id;
    private UUID foodId;
    private UUID userId;
    private String name;
    private String pluralName;
    private BigDecimal amount;
    private String sourceUrl;
    private LocalDate checkedOn;
}
