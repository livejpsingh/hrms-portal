FROM maven:3-eclipse-temurin-27 AS build
WORKDIR /workspace
COPY pom.xml .
COPY onboarding-docs-service onboarding-docs-service
RUN mvn -B -f onboarding-docs-service/pom.xml package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/onboarding-docs-service/target/onboarding-docs-service-*.jar app.jar
EXPOSE 8086
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
