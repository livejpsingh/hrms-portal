FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY pom.xml .
COPY audit-log-service audit-log-service
RUN mvn -B -f audit-log-service/pom.xml package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/audit-log-service/target/audit-log-service-*.jar app.jar
EXPOSE 8089
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
