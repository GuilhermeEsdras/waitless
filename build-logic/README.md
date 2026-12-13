<a id="top"></a>

<p align="center">
  <a href="../README.md">
    <img src="../docs/brand/assets/icon.svg" alt="Waitless" width="38">
  </a>
</p>

<h1 align="center">build-logic</h1>

<p align="center">
  <strong>Gradle convention plugins and centralized dependency pinning so every build stays tiny, repeatable, and CI-verified.</strong>
</p>

<p align="center">
  <img alt="Gradle Kotlin DSL" src="https://img.shields.io/badge/Gradle-Kotlin_DSL-02303A?style=flat-square&logo=gradle&logoColor=white">
  <img alt="Kotlin 2.5" src="https://img.shields.io/badge/Kotlin_2.5-7F52FF?style=flat-square&logo=kotlin&logoColor=white">
  <img alt="Java 25" src="https://img.shields.io/badge/Java_25_Toolchain-E76F00?style=flat-square&logo=openjdk&logoColor=white">
  <img alt="Apache Avro" src="https://img.shields.io/badge/Avro_Codegen-E76F00?style=flat-square&logo=apache&logoColor=white">
  <img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white">
</p>

<p align="center">
  📍 <a href="../README.md">Waitless</a> / <strong>build-logic</strong> · Step 5 of 8<br>
  <a href="../apps/api/README.md">api</a> · <a href="../apps/web/README.md">web</a> · <a href="../contracts/README.md">contracts</a> · <a href="../design/README.md">design</a> · <strong>build-logic</strong> · <a href="../infra/README.md">infra</a> · <a href="../scripts/README.md">scripts</a> · <a href="../docs/README.md">docs</a>
</p>

---

## Table of Contents

- [Why this folder exists](#why-this-folder-exists)
- [Build and CI flow](#build-and-ci-flow)
- [Code highlights from the build system](#code-highlights-from-the-build-system)
- [Convention plugins and version catalog](#convention-plugins-and-version-catalog)
- [Path-filtered CI pipelines](#path-filtered-ci-pipelines)

## Why this folder exists

When Gradle builds grow, duplicate `compileOptions`, Kotlin compiler flags, JUnit setup, and inline
dependency versions turn every module into boilerplate. `build-logic` extracts those rules into
reusable precompiled script plugins while [`gradle/libs.versions.toml`](../gradle/libs.versions.toml)
acts as the single version ledger for Java 25, Kotlin 2.5, Spring Boot 4.2, Spring Modulith 2.2,
Avro 1.12, and Confluent serializers.

> [!NOTE]
> Every dependency version across the JVM and Node toolchains is pinned to an exact version.
> Upgrades happen deliberately in their own dedicated PR, never accidentally during feature work.

## Build and CI flow

```mermaid
flowchart LR
  TOML["gradle/libs.versions.toml<br/>(Exact Version Catalog)"] --> BL["build-logic plugins"]
  AVSC["contracts/events/*.avsc"] --> AVRO["AvroGenerate.kt"]
  AVRO --> BL
  BL --> API["apps/api/build.gradle.kts"]
  API --> CI["GitHub Actions<br/>api.yml · e2e.yml"]
```

## Code highlights from the build system

### 1. Clean consumer build file (`apps/api/build.gradle.kts`)

Because all toolchain and codegen logic lives in `build-logic`, [`apps/api/build.gradle.kts`](../apps/api/build.gradle.kts)
stays clean and declarative:

```kotlin
plugins {
    id("waitless.spring-app")
    id("waitless.avro")
}
```

### 2. Automatic Avro compilation into `main` sources

[`waitless.avro.gradle.kts`](src/main/kotlin/waitless.avro.gradle.kts) wires
[`AvroGenerate.kt`](src/main/kotlin/AvroGenerate.kt) directly into `sourceSets.main`, so IntelliJ,
Gradle, and Docker builds always compile fresh Avro classes automatically:

```kotlin
val generateAvro = tasks.register<AvroGenerate>("generateAvro") {
    schemas.from(rootProject.fileTree("contracts/events") { include("*.avsc") })
    outputDir = layout.buildDirectory.dir("generated/sources/avro")
}

sourceSets.main { java.srcDir(generateAvro) }
```

## Convention plugins and version catalog

| File | Purpose |
|---|---|
| [`waitless.spring-app.gradle.kts`](src/main/kotlin/waitless.spring-app.gradle.kts) | Enforces Java 25 + Kotlin 2.5 toolchains, `-Xjsr305=strict`, `-parameters`, JUnit Platform test logging |
| [`waitless.code-quality.gradle.kts`](src/main/kotlin/waitless.code-quality.gradle.kts) | Formats Java and Kotlin (Spotless) and fails the build on Error Prone findings |
| [`waitless.avro.gradle.kts`](src/main/kotlin/waitless.avro.gradle.kts) | Registers `generateAvro` task and adds generated classes to main compilation |
| [`AvroGenerate.kt`](src/main/kotlin/AvroGenerate.kt) | Compiles `contracts/events/*.avsc` using Apache Avro compiler |
| [`build.gradle.kts`](build.gradle.kts) | Declares plugin dependencies mapped from the version catalog |
| [`gradle/libs.versions.toml`](../gradle/libs.versions.toml) | Exact pinned versions for Spring Boot `4.2.0`, Modulith `2.2.0`, Avro `1.12.2`, Confluent `8.4.1`, ArchUnit `1.5.1` |

## Path-filtered CI pipelines

<details>
<summary>🚀 GitHub Actions workflows triggered per workspace path</summary>

| Workflow | Triggers on changes in | What it verifies |
|---|---|---|
| [`api.yml`](../.github/workflows/api.yml) | `apps/api/**`, `build-logic/**`, `contracts/**`, `gradle/**` | Unit, ArchUnit, Spring Modulith, OpenAPI contract, and real Postgres/Kafka Testcontainers ITs |
| [`web.yml`](../.github/workflows/web.yml) | `apps/web/**`, `design/tokens.json`, `contracts/openapi/**` | `pnpm install --frozen-lockfile`, Go 1.26 setup, `check:messages`, `typecheck`, `pnpm build` |
| [`e2e.yml`](../.github/workflows/e2e.yml) | `apps/**`, `contracts/**`, `build-logic/**`, `infra/compose.yaml` | Boots Compose stack + API + Go-enabled production Web build and runs multi-device Playwright E2E |

</details>

---

<table width="100%">
  <tr>
    <td align="left" width="33%"><a href="../design/README.md">← Previous: design</a></td>
    <td align="center" width="34%"><a href="../README.md">⌂ Repository Home</a> · <a href="#top">↑ Back to top</a></td>
    <td align="right" width="33%"><a href="../infra/README.md">Next: infra →</a></td>
  </tr>
</table>
