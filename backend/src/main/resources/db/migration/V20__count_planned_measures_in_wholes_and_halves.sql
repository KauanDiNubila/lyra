update planned_item
set measure_name = null, measure_plural_name = null, measure_amount = null
from food
where food.id = planned_item.food_id
  and (food.source_reference, planned_item.measure_amount)
      in (('taco:88', 355), ('taco:88', 70), ('taco:89', 355), ('taco:91', 140));

update planned_item_alternative
set measure_name = null, measure_plural_name = null, measure_amount = null
from food
where food.id = planned_item_alternative.food_id
  and (food.source_reference, planned_item_alternative.measure_amount)
      in (('taco:88', 355), ('taco:88', 70), ('taco:89', 355), ('taco:91', 140));

update planned_item
set quantity_amount = greatest(round(quantity_amount * 2 / measure_amount), 1) * 0.5 * measure_amount
where measure_amount is not null;

update planned_item_alternative
set quantity_amount = greatest(round(quantity_amount * 2 / measure_amount), 1) * 0.5 * measure_amount
where measure_amount is not null;
