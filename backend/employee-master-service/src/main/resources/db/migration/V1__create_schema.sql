CREATE TABLE employees (
    id uuid NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    designation character varying(128),
    email character varying(128),
    employee_id character varying(32) NOT NULL,
    employer_entity_id character varying(32) NOT NULL,
    employment_type character varying(32) NOT NULL,
    full_name character varying(128) NOT NULL,
    grade character varying(32),
    pan_encrypted character varying(256),
    status character varying(32) NOT NULL,
    uan_number character varying(32),
    updated_at timestamp(6) with time zone NOT NULL
);

CREATE TABLE offboarding_case (
    id uuid NOT NULL,
    asset_clearance character varying(32) NOT NULL,
    case_id character varying(64) NOT NULL,
    checker_id character varying(255),
    employee_id character varying(64) NOT NULL,
    employee_name character varying(200) NOT NULL,
    fnf_amount character varying(64) NOT NULL,
    fnf_status character varying(32) NOT NULL,
    last_working_day character varying(32) NOT NULL,
    maker_id character varying(255),
    reason character varying(500),
    remarks character varying(500),
    updated_at timestamp(6) with time zone NOT NULL
);

CREATE TABLE project_allocations (
    id uuid NOT NULL,
    active boolean NOT NULL,
    allocation_type character varying(32) NOT NULL,
    client_bgv_cleared boolean NOT NULL,
    client_code character varying(64),
    created_at timestamp(6) with time zone NOT NULL,
    employee_id character varying(32) NOT NULL,
    end_date date,
    project_code character varying(64),
    start_date date,
    updated_at timestamp(6) with time zone NOT NULL
);

ALTER TABLE ONLY employees
    ADD CONSTRAINT employees_pkey PRIMARY KEY (id);

ALTER TABLE ONLY offboarding_case
    ADD CONSTRAINT offboarding_case_pkey PRIMARY KEY (id);

ALTER TABLE ONLY project_allocations
    ADD CONSTRAINT project_allocations_pkey PRIMARY KEY (id);

ALTER TABLE ONLY offboarding_case
    ADD CONSTRAINT ukarwoh30pxvid3my5xpwa46g80 UNIQUE (case_id);

ALTER TABLE ONLY employees
    ADD CONSTRAINT ukovvvp79dq21byf7svnuekb6iw UNIQUE (employee_id);
