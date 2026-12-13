plugins {
    `kotlin-dsl`
}

dependencies {
    implementation(libs.gradle.kotlin)
    implementation(libs.gradle.kotlin.allopen)
    implementation(libs.gradle.spring.boot)
    implementation(libs.avro.compiler)
    implementation(libs.gradle.spotless)
    implementation(libs.gradle.errorprone)
    // Lets convention plugins read the version catalog (gradle/gradle#15383).
    implementation(files(libs.javaClass.superclass.protectionDomain.codeSource.location))
}
