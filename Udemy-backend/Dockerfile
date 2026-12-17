# One Dockerfile for every Spring Boot app in this project (the 2 platform apps and the 6 services).
# Choose the app with the build argument MODULE_PATH, for example:
#   docker build --build-arg MODULE_PATH=services/user-service -t rean-user-service .
# docker-compose.yml sets this for you (profile "full").
#
# The build context is this folder (Udemy-backend). Tests are skipped here: they need Docker themselves.

FROM gradle:8.14.3-jdk21 AS build
ARG MODULE_PATH
WORKDIR /src
COPY . .
# "services/user-service" becomes the Gradle task ":services:user-service:bootJar".
# The cache mount keeps the downloaded libraries, so the next app builds faster.
# sharing=locked: Docker builds the apps at the same time, but two Gradle builds cannot use one cache at once,
# so they take turns (it also saves memory).
RUN --mount=type=cache,target=/home/gradle/.gradle,sharing=locked \
    test -n "$MODULE_PATH" \
    && gradle --no-daemon -x test ":$(echo "$MODULE_PATH" | tr / :):bootJar"

FROM eclipse-temurin:21-jre
ARG MODULE_PATH
WORKDIR /app
RUN useradd --system --create-home --shell /usr/sbin/nologin app
# bootJar is named <project>.jar (see buildSrc), and the plain jar is switched off, so there is only one file.
COPY --from=build /src/${MODULE_PATH}/build/libs/*.jar /app/app.jar
USER app
# Small memory use, because the full stack runs 8 of these on one computer.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
