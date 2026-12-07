alter table food drop constraint food_source_check;

alter table food
    add constraint food_source_check check (source in ('TACO', 'CUSTOM', 'OPEN_FOOD_FACTS', 'CATALOG'));

alter table food
    add column discontinued boolean not null default false;
