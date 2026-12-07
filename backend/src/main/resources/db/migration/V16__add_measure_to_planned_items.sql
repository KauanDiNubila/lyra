alter table planned_item
    add column measure_name        varchar(40),
    add column measure_plural_name varchar(40),
    add column measure_amount      numeric check (measure_amount > 0),
    add constraint planned_item_measure_check check (
        (measure_name is null) = (measure_plural_name is null) and (measure_name is null) = (measure_amount is null));

alter table planned_item_alternative
    add column measure_name        varchar(40),
    add column measure_plural_name varchar(40),
    add column measure_amount      numeric check (measure_amount > 0),
    add constraint planned_item_alternative_measure_check check (
        (measure_name is null) = (measure_plural_name is null) and (measure_name is null) = (measure_amount is null));
