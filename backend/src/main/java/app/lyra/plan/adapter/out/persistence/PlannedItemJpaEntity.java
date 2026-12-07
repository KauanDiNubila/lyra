package app.lyra.plan.adapter.out.persistence;

import app.lyra.food.domain.MeasurementUnit;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "planned_item")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PlannedItemJpaEntity {

    @Id
    private UUID id;
    private int itemOrder;
    private UUID foodId;
    private BigDecimal quantityAmount;
    @Enumerated(EnumType.STRING)
    private MeasurementUnit quantityUnit;
    private String measureName;
    private String measurePluralName;
    private BigDecimal measureAmount;
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @BatchSize(size = 50)
    @JoinColumn(name = "item_id", nullable = false)
    @OrderBy("alternativeOrder")
    private List<PlannedAlternativeJpaEntity> alternatives = new ArrayList<>();
}
