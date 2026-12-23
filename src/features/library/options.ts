export const MUSCLE_OPTIONS = [
  "abdominals",
  "abductors",
  "adductors",
  "biceps",
  "calves",
  "chest",
  "forearms",
  "glutes",
  "hamstrings",
  "lats",
  "lower back",
  "middle back",
  "neck",
  "quadriceps",
  "shoulders",
  "traps",
  "triceps",
] as const;

export const EQUIPMENT_OPTIONS = [
  "body only",
  "dumbbell",
  "barbell",
  "e-z curl bar",
  "kettlebells",
  "machine",
  "cable",
  "bands",
  "medicine ball",
  "exercise ball",
  "foam roll",
  "other",
] as const;

export const QUICK_EQUIPMENT = ["body only", "dumbbell"] as const;

export function titleCase(value: string): string {
  return value.replace(/\b\w/g, (character) => character.toUpperCase());
}

export function muscleLabel(muscles: string[]): string {
  const first = muscles[0];
  return first ? titleCase(first) : "General";
}

export function equipmentLabel(equipment: string | null): string {
  return equipment ? titleCase(equipment) : "No equipment listed";
}
