export const USE_CASES = [
  { slug: "barbershops", sampleNumber: "A007", sampleAhead: 2, icon: "scissors" },
  { slug: "clinics", sampleNumber: "C014", sampleAhead: 3, icon: "cross" },
  { slug: "food-trucks", sampleNumber: "F023", sampleAhead: 4, icon: "flame" },
  { slug: "events", sampleNumber: "E108", sampleAhead: 5, icon: "ticket" },
] as const;

export type UseCase = (typeof USE_CASES)[number];
export type UseCaseSlug = UseCase["slug"];

export function getUseCase(slug: string): UseCase | undefined {
  return USE_CASES.find((item) => item.slug === slug);
}
