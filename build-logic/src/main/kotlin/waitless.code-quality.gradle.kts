// Formatting (Spotless) and compile-time bug checks (Error Prone) for Java and Kotlin.
import net.ltgt.gradle.errorprone.errorprone

plugins {
    java
    id("com.diffplug.spotless")
    id("net.ltgt.errorprone")
}

val libs = the<org.gradle.accessors.dm.LibrariesForLibs>()

dependencies {
    errorprone(libs.errorprone.core)
}

spotless {
    java {
        target("src/*/java/**/*.java")
        palantirJavaFormat(libs.versions.palantir.java.format.get())
        removeUnusedImports()
    }
    kotlin {
        target("src/*/kotlin/**/*.kt")
        ktlint(libs.versions.ktlint.get())
    }
}

tasks.withType<JavaCompile>().configureEach {
    options.compilerArgs.add("-Werror")
    options.errorprone {
        // Avro classes are generated.
        excludedPaths = ".*/build/generated/.*"
        // Token hashes and push bodies travel in records that are never compared.
        disable("ArrayRecordComponent")
        // while ((next = ...)) is the plain way to drain a queue.
        disable("AssignmentExpression")
    }
}
