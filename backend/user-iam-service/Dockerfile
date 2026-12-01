FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY pom.xml .
COPY hrms-cache-starter hrms-cache-starter
COPY user-iam-service user-iam-service
RUN mvn -B -pl user-iam-service -am package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/user-iam-service/target/user-iam-service-*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
