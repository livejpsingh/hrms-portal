FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY pom.xml .
COPY hrms-cache-starter hrms-cache-starter
COPY recruitment-service recruitment-service
RUN mvn -B -pl recruitment-service -am package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/recruitment-service/target/recruitment-service-*.jar app.jar
EXPOSE 8083
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
