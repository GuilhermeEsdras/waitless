pluginManagement {
    includeBuild("build-logic")
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
}

dependencyResolutionManagement {
    repositories {
        mavenCentral()
        maven("https://packages.confluent.io/maven/") {
            content { includeGroup("io.confluent") }
        }
    }
}

rootProject.name = "waitless"

include(":apps:api")
