FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY . .
RUN mvn -B -pl time-attendance-service -am package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/time-attendance-service/target/time-attendance-service-*.jar app.jar
EXPOSE 8091
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
