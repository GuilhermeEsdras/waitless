package tech.esdras.waitless;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packages = "tech.esdras.waitless", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    @ArchTest
    static final ArchRule domainAndUseCasesStayFrameworkFree = noClasses()
            .that()
            .resideInAnyPackage(
                    "..queueing.domain..",
                    "..queueing.application..",
                    "..identity.domain..",
                    "..identity.application..",
                    "..organizations.domain..",
                    "..organizations.application..")
            .should()
            .dependOnClassesThat()
            .resideInAnyPackage("org.springframework..", "org.apache.kafka..", "jakarta.persistence..");

    @ArchTest
    static final ArchRule adaptersDoNotUseEachOther = noClasses()
            .that()
            .resideInAPackage("..adapter.web..")
            .should()
            .dependOnClassesThat()
            .resideInAnyPackage("..adapter.jdbc..", "..adapter.kafka..");
}
