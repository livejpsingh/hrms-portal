CREATE TABLE candidate_application (
    id uuid NOT NULL,
    application_id character varying(64) NOT NULL,
    candidate_email character varying(200) NOT NULL,
    candidate_name character varying(200) NOT NULL,
    created_at timestamp(6) with time zone NOT NULL,
    education character varying(128) NOT NULL,
    exp_years integer NOT NULL,
    pan_number character varying(32),
    requisition_id character varying(64) NOT NULL,
    skills_csv character varying(1024) NOT NULL,
    status character varying(32) NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL
);

CREATE TABLE job_requisition (
    id uuid NOT NULL,
    client_account character varying(128),
    created_at timestamp(6) with time zone NOT NULL,
    grade character varying(32) NOT NULL,
    hiring_manager_id character varying(64) NOT NULL,
    job_title character varying(200) NOT NULL,
    mandatory_skills_csv character varying(1024) NOT NULL,
    max_exp_years integer NOT NULL,
    min_education character varying(128) NOT NULL,
    min_exp_years integer NOT NULL,
    requisition_id character varying(64) NOT NULL,
    status character varying(32) NOT NULL,
    updated_at timestamp(6) with time zone NOT NULL
);

ALTER TABLE ONLY candidate_application
    ADD CONSTRAINT candidate_application_pkey PRIMARY KEY (id);

ALTER TABLE ONLY job_requisition
    ADD CONSTRAINT job_requisition_pkey PRIMARY KEY (id);

ALTER TABLE ONLY job_requisition
    ADD CONSTRAINT uk10nniw9w2k9jtqkoin5loce9w UNIQUE (requisition_id);

ALTER TABLE ONLY candidate_application
    ADD CONSTRAINT uk2tulwrjbhb6ys47mervfqjg63 UNIQUE (application_id);
