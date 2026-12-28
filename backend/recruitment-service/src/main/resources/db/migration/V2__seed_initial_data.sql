INSERT INTO job_requisition (id, client_account, created_at, grade, hiring_manager_id, job_title, mandatory_skills_csv, max_exp_years, min_education, min_exp_years, requisition_id, status, updated_at)
VALUES
    (gen_random_uuid(), 'BFSI-CITI-01', CURRENT_TIMESTAMP, 'C3A', 'EMP1002', 'Senior Java Microservices Architect', 'JDK 25,Spring Boot,Kafka,Dapr,Kubernetes', 12, 'B.Tech / M.Tech CS', 8, 'REQ-JD-001', 'OPEN', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'FINTECH-HSBC-02', CURRENT_TIMESTAMP, 'C2B', 'EMP1008', 'Lead Angular Frontend Engineer', 'Angular 19,TypeScript,Tailwind CSS,RxJS', 9, 'B.E. / B.Tech', 5, 'REQ-JD-002', 'OPEN', CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

INSERT INTO candidate_application (id, application_id, candidate_email, candidate_name, created_at, education, exp_years, pan_number, requisition_id, skills_csv, status, updated_at)
VALUES
    (gen_random_uuid(), 'APP-2026-001', 'aarav.sharma@example.com', 'Aarav Sharma', CURRENT_TIMESTAMP, 'B.Tech CS', 9, 'AARAV1234S', 'REQ-JD-001', 'JDK 25, Spring Boot, Kafka, Kubernetes', 'SELECTED', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'APP-2026-002', 'meera.krishnan@example.com', 'Meera Krishnan', CURRENT_TIMESTAMP, 'B.E. IT', 6, 'MEERA5678K', 'REQ-JD-002', 'Angular 19, TypeScript, Tailwind CSS', 'SELECTED', CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'APP-2026-005', 'rohan.deshmukh@example.com', 'Rohan Deshmukh', CURRENT_TIMESTAMP, 'B.Tech CS', 7, 'ROHAN9876D', 'REQ-JD-001', 'Java 21, Spring Boot, Microservices', 'SELECTED', CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
