CREATE TABLE leave_request (
    id uuid NOT NULL,
    approver_id character varying(64),
    days numeric(5,2) NOT NULL,
    employee_id character varying(64) NOT NULL,
    end_date date NOT NULL,
    leave_type character varying(32) NOT NULL,
    start_date date NOT NULL,
    status character varying(32) NOT NULL
);

CREATE TABLE timesheet_entry (
    timesheet_id character varying(64) NOT NULL,
    approval_status character varying(32) NOT NULL,
    approver_id character varying(64),
    billable_hours numeric(6,2) NOT NULL,
    employee_id character varying(64) NOT NULL,
    leave_days numeric(5,2),
    leave_type character varying(32),
    lop_days numeric(5,2) NOT NULL,
    night_shift_days integer NOT NULL,
    non_billable_hours numeric(6,2) NOT NULL,
    pay_month character varying(7) NOT NULL,
    project_code character varying(64) NOT NULL,
    remarks character varying(512),
    week_start date NOT NULL
);

ALTER TABLE ONLY leave_request
    ADD CONSTRAINT leave_request_pkey PRIMARY KEY (id);

ALTER TABLE ONLY timesheet_entry
    ADD CONSTRAINT timesheet_entry_pkey PRIMARY KEY (timesheet_id);
