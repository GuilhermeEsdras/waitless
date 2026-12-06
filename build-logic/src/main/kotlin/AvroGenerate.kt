import org.apache.avro.Schema
import org.apache.avro.compiler.specific.SpecificCompiler
import org.apache.avro.generic.GenericData
import org.gradle.api.DefaultTask
import org.gradle.api.file.ConfigurableFileCollection
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.tasks.CacheableTask
import org.gradle.api.tasks.InputFiles
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.PathSensitive
import org.gradle.api.tasks.PathSensitivity
import org.gradle.api.tasks.TaskAction

/** Generates Java classes from the Avro schemas in `contracts/events`, the single source of truth for events. */
@CacheableTask
abstract class AvroGenerate : DefaultTask() {

    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val schemas: ConfigurableFileCollection

    @get:OutputDirectory
    abstract val outputDir: DirectoryProperty

    @TaskAction
    fun generate() {
        val out = outputDir.get().asFile
        out.deleteRecursively()
        out.mkdirs()
        val parser = Schema.Parser()
        schemas.files.sortedBy { it.name }.forEach { file ->
            SpecificCompiler(parser.parse(file)).apply {
                setStringType(GenericData.StringType.String)
                setFieldVisibility(SpecificCompiler.FieldVisibility.PRIVATE)
                isCreateSetters = false
            }.compileToDestination(file, out)
        }
    }
}
