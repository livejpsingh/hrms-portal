FROM maven:3-eclipse-temurin-27 AS build
WORKDIR /workspace
COPY . .
RUN mvn -B -pl notification-pdf-service -am package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/notification-pdf-service/target/notification-pdf-service-*.jar app.jar
EXPOSE 8090
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
