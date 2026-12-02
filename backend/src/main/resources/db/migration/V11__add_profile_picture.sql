alter table app_user
    add column picture_url varchar(2048),
    add column custom_picture_updated_at timestamptz;

create table user_picture (
    user_id uuid  primary key references app_user (id) on delete cascade,
    content bytea not null
);
