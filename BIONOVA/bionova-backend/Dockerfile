FROM eclipse-temurin:17-jdk

WORKDIR /app

COPY . .

RUN chmod +x mvnw
RUN ./mvnw clean package -DskipTests

CMD ["sh","-c","java -Djava.net.preferIPv4Stack=true -Dserver.port=$PORT -jar target/bionova-backend-0.0.1-SNAPSHOT.jar"]
