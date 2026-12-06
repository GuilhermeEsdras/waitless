# build-logic

Gradle convention plugins: build configuration written once and applied by name. Versions come
from `gradle/libs.versions.toml`, never from a build file.

```text
build-logic
├── build.gradle.kts
├── settings.gradle.kts
└── src/main/kotlin
    ├── waitless.spring-app.gradle.kts   Java 25 and Kotlin toolchains, Spring Boot, test setup
    ├── waitless.avro.gradle.kts         Registers generateAvro and adds its output to main
    └── AvroGenerate.kt                  The task: contracts/events/*.avsc → Java classes
```

`apps/api/build.gradle.kts` only applies `waitless.spring-app` and `waitless.avro` and lists its
dependencies.
