CREATE TABLE employer_entities (
    id uuid NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    employer_entity_id character varying(32) NOT NULL,
    epfo_establishment_code character varying(32) NOT NULL,
    legal_name character varying(256) NOT NULL,
    pan character varying(16) NOT NULL,
    tan character varying(16) NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL
);

CREATE TABLE payroll_records (
    id uuid NOT NULL,
    basic_salary numeric(14,2) NOT NULL,
    batch_id character varying(64) NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    employee_id character varying(32) NOT NULL,
    employee_name character varying(128),
    employer_entity_id character varying(32) NOT NULL,
    employer_tan character varying(16) NOT NULL,
    epf_employee_12_pct numeric(14,2) NOT NULL,
    form16_doc_id character varying(64),
    gross_earnings numeric(14,2) NOT NULL,
    hra numeric(14,2) NOT NULL,
    lop_days integer NOT NULL,
    net_pay numeric(14,2) NOT NULL,
    pay_month character varying(7) NOT NULL,
    payroll_id character varying(64) NOT NULL,
    payslip_doc_id character varying(64),
    professional_tax numeric(14,2) NOT NULL,
    special_allowance numeric(14,2) NOT NULL,
    status character varying(32) NOT NULL,
    tds numeric(14,2) NOT NULL,
    total_deductions numeric(14,2) NOT NULL,
    uan_number character varying(32)
);

ALTER TABLE ONLY employer_entities
    ADD CONSTRAINT employer_entities_pkey PRIMARY KEY (id);

ALTER TABLE ONLY payroll_records
    ADD CONSTRAINT payroll_records_pkey PRIMARY KEY (id);

ALTER TABLE ONLY payroll_records
    ADD CONSTRAINT uk4vjq4khply493vg2u6o3ideu1 UNIQUE (payroll_id);

ALTER TABLE ONLY employer_entities
    ADD CONSTRAINT ukk4m5db6fm4cax9uimjkth81x0 UNIQUE (employer_entity_id);
