CREATE TABLE user_profile (
    id uuid NOT NULL,
    avatar_url text,
    created_at timestamp(6) with time zone NOT NULL,
    default_dashboard character varying(32) NOT NULL,
    department character varying(120),
    designation character varying(120),
    email character varying(200) NOT NULL,
    employee_id character varying(64),
    employer_entity_id character varying(64) NOT NULL,
    full_name character varying(200) NOT NULL,
    roles_csv character varying(512) NOT NULL,
    sso_protocol character varying(32) NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL,
    user_id character varying(64) NOT NULL
);

ALTER TABLE ONLY user_profile
    ADD CONSTRAINT ukebc21hy5j7scdvcjt0jy6xxrv UNIQUE (user_id);

ALTER TABLE ONLY user_profile
    ADD CONSTRAINT uktcks72p02h4dp13cbhxne17ad UNIQUE (email);

ALTER TABLE ONLY user_profile
    ADD CONSTRAINT user_profile_pkey PRIMARY KEY (id);
