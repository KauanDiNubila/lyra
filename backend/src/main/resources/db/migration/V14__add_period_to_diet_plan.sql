alter table diet_plan
    add column starts_on date,
    add column ends_on   date,
    add constraint diet_plan_period_check check (ends_on is null or (starts_on is not null and ends_on >= starts_on));
