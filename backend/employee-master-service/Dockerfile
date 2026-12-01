FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY pom.xml .
COPY hrms-cache-starter hrms-cache-starter
COPY employee-master-service employee-master-service
RUN mvn -B -f employee-master-service/pom.xml package -DskipTests

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
COPY --from=build /workspace/employee-master-service/target/employee-master-service-*.jar app.jar
EXPOSE 8087
ENTRYPOINT ["java", "-XX:+UseZGC", "-jar", "app.jar"]
