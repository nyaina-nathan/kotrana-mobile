import { ApiError, apiRequest } from "@/lib/api";

export type LibraryExerciseSummary = {
  id: string;
  name: string;
  imageUrl: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string | null;
  level: string | null;
  category: string | null;
};

export type LibraryExerciseDetail = LibraryExerciseSummary & {
  force: string | null;
  mechanic: string | null;
  instructions: string[];
};

export type PaginatedLibraryExercises = {
  data: LibraryExerciseSummary[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type LibraryExercisesQuery = {
  search?: string;
  muscle?: string;
  equipment?: string[];
  page?: number;
};

export async function listLibraryExercises(
  query: LibraryExercisesQuery = {},
): Promise<PaginatedLibraryExercises> {
  const parts: string[] = [];
  const search = query.search?.trim();
  if (search) {
    parts.push(`search=${encodeURIComponent(search)}`);
  }
  if (query.muscle) {
    parts.push(`muscle=${encodeURIComponent(query.muscle)}`);
  }
  if (query.equipment && query.equipment.length > 0) {
    parts.push(`equipment=${encodeURIComponent(query.equipment.join(","))}`);
  }
  if (query.page !== undefined) {
    parts.push(`page=${query.page}`);
  }
  const suffix = parts.length > 0 ? `?${parts.join("&")}` : "";
  return apiRequest<PaginatedLibraryExercises>(
    `/library/exercises${suffix}`,
  );
}

export async function getLibraryExercise(
  id: string,
): Promise<LibraryExerciseDetail> {
  return apiRequest<LibraryExerciseDetail>(
    `/library/exercises/${encodeURIComponent(id)}`,
  );
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
