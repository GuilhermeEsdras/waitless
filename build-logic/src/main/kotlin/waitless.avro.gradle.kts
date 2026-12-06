// Generates Java classes from contracts/events/*.avsc and adds them to the main source set.
plugins {
    java
}

val generateAvro = tasks.register<AvroGenerate>("generateAvro") {
    schemas.from(rootProject.fileTree("contracts/events") { include("*.avsc") })
    outputDir = layout.buildDirectory.dir("generated/sources/avro")
}

sourceSets.main { java.srcDir(generateAvro) }
