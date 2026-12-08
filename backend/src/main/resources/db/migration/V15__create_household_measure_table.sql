create table household_measure (
    id          uuid         primary key,
    food_id     uuid         not null references food (id) on delete cascade,
    user_id     uuid         references app_user (id) on delete cascade,
    name        varchar(40)  not null,
    plural_name varchar(40)  not null,
    amount      numeric      not null check (amount > 0),
    source_url  varchar(500),
    checked_on  date,
    constraint household_measure_source_check check ((user_id is null) = (source_url is not null and checked_on is not null))
);

create index household_measure_food_id_idx on household_measure (food_id);

create unique index household_measure_seeded_name_idx on household_measure (food_id, lower(name)) where user_id is null;

create unique index household_measure_own_name_idx on household_measure (food_id, user_id, lower(name)) where user_id is not null;
