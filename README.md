# pdf-gen-app

Spring Boot application with Web and Lombok dependencies.

## Requirements

- Java 17+
- Maven 3.6+

## Run

```bash
mvn spring-boot:run
```

The app starts on http://localhost:8080. Try the health endpoint: http://localhost:8080/health

## Build

```bash
mvn clean package
java -jar target/pdf-gen-app-0.0.1-SNAPSHOT.jar
```
