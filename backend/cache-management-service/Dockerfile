FROM maven:3-eclipse-temurin-27 AS build
WORKDIR /workspace
COPY . .
RUN mvn -B -pl cache-management-service -am package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/cache-management-service/target/cache-management-service-*.jar app.jar
EXPOSE 8082
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
