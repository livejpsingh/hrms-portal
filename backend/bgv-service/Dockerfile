FROM maven:3-eclipse-temurin-27 AS build
WORKDIR /workspace
COPY pom.xml .
COPY bgv-service bgv-service
RUN mvn -B -f bgv-service/pom.xml package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/bgv-service/target/bgv-service-*.jar app.jar
EXPOSE 8085
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
