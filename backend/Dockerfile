FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN ./mvnw -q -B dependency:go-offline
COPY src src
RUN ./mvnw -q -B package -Dmaven.test.skip=true

FROM eclipse-temurin:25-jre
RUN useradd --system --no-create-home lyra
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
USER lyra
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
