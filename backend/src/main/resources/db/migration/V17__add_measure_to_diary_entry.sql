alter table diary_entry
    add column measure_name                varchar(40),
    add column measure_plural_name         varchar(40),
    add column measure_amount              numeric check (measure_amount > 0),
    add column planned_measure_name        varchar(40),
    add column planned_measure_plural_name varchar(40),
    add column planned_measure_amount      numeric check (planned_measure_amount > 0),
    add constraint diary_entry_measure_check check (
        (measure_name is null) = (measure_plural_name is null) and (measure_name is null) = (measure_amount is null)),
    add constraint diary_entry_planned_measure_check check (
        (planned_measure_name is null) = (planned_measure_plural_name is null)
            and (planned_measure_name is null) = (planned_measure_amount is null)
            and (planned_measure_name is null or planned_slot is not null));
