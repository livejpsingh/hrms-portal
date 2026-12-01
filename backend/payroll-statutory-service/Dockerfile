FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY pom.xml .
COPY payroll-statutory-service payroll-statutory-service
RUN mvn -B -f payroll-statutory-service/pom.xml package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/payroll-statutory-service/target/payroll-statutory-service-*.jar app.jar
EXPOSE 8088
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
