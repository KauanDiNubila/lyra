update planned_item item
set (measure_name, measure_plural_name, measure_amount) = (
    select m.name, m.plural_name, m.amount
    from household_measure m
    where m.food_id = item.food_id and m.user_id is null and lower(m.name) in ('unidade', 'fatia', 'lata', 'garrafa')
      and item.quantity_amount >= m.amount / 2
    order by array_position(array['unidade', 'fatia', 'lata', 'garrafa'], lower(m.name))
    limit 1)
where item.measure_name is null
  and exists (
    select 1 from household_measure m
    where m.food_id = item.food_id and m.user_id is null and lower(m.name) in ('unidade', 'fatia', 'lata', 'garrafa')
      and item.quantity_amount >= m.amount / 2);

update planned_item_alternative alternative
set (measure_name, measure_plural_name, measure_amount) = (
    select m.name, m.plural_name, m.amount
    from household_measure m
    where m.food_id = alternative.food_id and m.user_id is null and lower(m.name) in ('unidade', 'fatia', 'lata', 'garrafa')
      and alternative.quantity_amount >= m.amount / 2
    order by array_position(array['unidade', 'fatia', 'lata', 'garrafa'], lower(m.name))
    limit 1)
where alternative.measure_name is null
  and exists (
    select 1 from household_measure m
    where m.food_id = alternative.food_id and m.user_id is null and lower(m.name) in ('unidade', 'fatia', 'lata', 'garrafa')
      and alternative.quantity_amount >= m.amount / 2);
