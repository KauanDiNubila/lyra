create table planned_item_alternative (
    id                uuid        primary key,
    item_id           uuid        not null references planned_item (id) on delete cascade,
    alternative_order integer     not null,
    food_id           uuid        not null references food (id) deferrable initially deferred,
    quantity_amount   numeric     not null check (quantity_amount > 0),
    quantity_unit     varchar(20) not null check (quantity_unit in ('GRAM', 'MILLILITER', 'PORTION'))
);

create index planned_item_alternative_item_id_idx on planned_item_alternative (item_id);
