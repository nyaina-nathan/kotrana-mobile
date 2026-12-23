import Constants from "expo-constants";
import { Platform } from "react-native";

import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "@/lib/auth-tokens";

export type User = {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
};

export type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export type SplitDays = Record<Weekday, string>;

export type Split = {
  id: string;
  name: string;
  days: SplitDays;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SplitListResponse = {
  data: Split[];
};

export type CreateSplitInput = {
  name: string;
  days: SplitDays;
  isActive?: boolean;
};

export type UpdateSplitInput = {
  name?: string;
  days?: SplitDays;
  isActive?: boolean;
};

export type TrackingType = "reps" | "duration";

export type Exercise = {
  id: string;
  libraryExerciseId: string;
  name: string;
  trackingType: TrackingType;
  imageUrl: string | null;
  primaryMuscles: string[];
  equipment: string | null;
  level: string | null;
};

export type ExerciseListResponse = {
  data: Exercise[];
};

export type CreateExerciseInput = {
  libraryExerciseId: string;
};

export type UpdateExerciseInput = {
  trackingType: TrackingType;
};

export type ActivityDay = {
  date: string;
  count: number;
};

export type ActivityResponse = {
  data: ActivityDay[];
};

export type BodyWeightEntry = {
  id: string;
  weightKg: number;
  measuredOn: string;
  createdAt: string;
};

export type BodyWeightListResponse = {
  data: BodyWeightEntry[];
};

export type CreateBodyWeightInput = {
  weightKg: number;
  measuredOn?: string;
};

export type Workout = {
  id: string;
  performedAt: string;
  finishedAt: string | null;
  durationMinutes: number;
  notes: string | null;
};

export type WorkoutListItem = Workout & {
  exerciseCount: number;
  setCount: number;
};

export type PaginatedWorkouts = {
  data: WorkoutListItem[];
  page: number;
  limit: number;
  total: number;
};

export type ListWorkoutsParams = {
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
};

export type CreateWorkoutInput = {
  performedAt?: string;
  notes?: string;
};

export type UpdateWorkoutInput = {
  performedAt?: string;
  notes?: string;
};

export type WeightUnit = "kg" | "lbs";

export type WorkoutSet = {
  id: string;
  exerciseId: string;
  position: number;
  reps: number | null;
  durationSeconds: number | null;
  weightKg: number | null;
  weightUnit: WeightUnit;
};

export type WorkoutDetail = Workout & {
  sets: WorkoutSet[];
};

export type CreateSetInput = {
  exerciseId: string;
  reps?: number;
  durationSeconds?: number;
  weightKg?: number;
  weightUnit?: WeightUnit;
};

export type UpdateSetInput = {
  reps?: number;
  durationSeconds?: number;
  weightKg?: number | null;
  weightUnit?: WeightUnit;
};

export type FinishWorkoutInput = {
  finishedAt?: string;
  durationMinutes?: number;
};

export type FinishExercise = {
  exerciseId: string;
  name: string;
  unit: TrackingType;
  previousTotal: number | null;
  total: number;
  difference: number | null;
};

export type FinishResult = {
  id: string;
  finishedAt: string;
  durationMinutes: number;
  exercises: FinishExercise[];
};

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = LoginInput & {
  displayName: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

// Login returns the user fields plus the token pair.
type LoginResponse = User & AuthTokens;

type ErrorPayload = {
  statusCode?: unknown;
  error?: unknown;
  message?: unknown;
};

export class ApiError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages.join(" "));
    this.name = "ApiError";
    this.status = status;
    this.messages = messages;
  }
}

export class NetworkError extends Error {
  constructor() {
    super("Network request failed");
    this.name = "NetworkError";
  }
}

const REQUEST_TIMEOUT_MS = 15_000;
const API_PORT = 3000;

function stripTrailingSlashes(value: string): string {
  return value.replace(/\/+$/, "");
}

function resolveApiBase(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) {
    return stripTrailingSlashes(configured);
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:${API_PORT}/api`;
  }

  const hostUri = Constants.expoConfig?.hostUri;
  let host = hostUri?.split(":")[0] || "localhost";

  if (
    Platform.OS === "android" &&
    (host === "localhost" || host === "127.0.0.1")
  ) {
    host = "10.0.2.2";
  }

  return `http://${host}:${API_PORT}/api`;
}

export const API_BASE_URL = resolveApiBase();

type RawRequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
};

function extractMessages(payload: unknown, fallback: string): string[] {
  if (payload && typeof payload === "object") {
    const { message } = payload as ErrorPayload;
    if (Array.isArray(message)) {
      const messages = message.filter(
        (item): item is string => typeof item === "string" && item.length > 0,
      );
      if (messages.length > 0) {
        return messages;
      }
    }
    if (typeof message === "string" && message.trim().length > 0) {
      return [message];
    }
  }
  return [fallback];
}

async function rawRequest<T>(
  path: string,
  options: RawRequestOptions = {},
): Promise<T> {
  const { method = "GET", body } = options;
  const accessToken = await getAccessToken();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
      ...(Platform.OS === "web" ? { cache: "no-store" as const } : null),
    });
  } catch {
    throw new NetworkError();
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text.length > 0) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const fallback = response.statusText || "Request failed";
    throw new ApiError(response.status, extractMessages(payload, fallback));
  }

  return payload as T;
}

type RequestOptions = RawRequestOptions & {
  /** Retry once after refreshing the session when the access token is expired. */
  auth?: boolean;
};

let refreshPromise: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    return false;
  }

  try {
    const tokens = await rawRequest<AuthTokens>("/auth/refresh", {
      method: "POST",
      body: { refreshToken },
    });
    await setTokens(tokens);
    return true;
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      // The refresh token is expired, revoked, or reused: the session is over.
      await clearTokens();
      return false;
    }
    throw error;
  }
}

/** Single-flight refresh; resolves false when the session cannot be renewed. */
function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = refreshTokens().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { auth = true, ...requestOptions } = options;

  try {
    return await rawRequest<T>(path, requestOptions);
  } catch (error) {
    if (!auth || !(error instanceof ApiError) || error.status !== 401) {
      throw error;
    }

    const refreshed = await refreshSession();
    if (!refreshed) {
      throw error;
    }

    return rawRequest<T>(path, requestOptions);
  }
}

export async function loginRequest(input: LoginInput): Promise<User> {
  const response = await rawRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: input,
  });
  await setTokens(response);
  return {
    id: response.id,
    email: response.email,
    displayName: response.displayName,
    createdAt: response.createdAt,
  };
}

export function registerRequest(input: RegisterInput): Promise<User> {
  return rawRequest<User>("/auth/register", { method: "POST", body: input });
}

export function getCurrentUser(): Promise<User> {
  return apiRequest<User>("/auth/me");
}

export async function logoutRequest(): Promise<void> {
  try {
    const refreshToken = await getRefreshToken();
    await rawRequest<void>("/auth/logout", {
      method: "POST",
      ...(refreshToken ? { body: { refreshToken } } : null),
    });
  } finally {
    await clearTokens();
  }
}

export async function getSplits(): Promise<Split[]> {
  const response = await apiRequest<SplitListResponse>("/splits");
  return response.data;
}

export function createSplit(input: CreateSplitInput): Promise<Split> {
  return apiRequest<Split>("/splits", { method: "POST", body: input });
}

export function updateSplit(
  id: string,
  input: UpdateSplitInput,
): Promise<Split> {
  return apiRequest<Split>(`/splits/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteSplit(id: string): Promise<void> {
  return apiRequest<void>(`/splits/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getActivity(
  from: string,
  to: string,
): Promise<ActivityDay[]> {
  const query = `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  const response = await apiRequest<ActivityResponse>(`/activity?${query}`);
  return response.data;
}

export async function getBodyWeights(): Promise<BodyWeightEntry[]> {
  const response = await apiRequest<BodyWeightListResponse>("/body-weights");
  return response.data;
}

export function createBodyWeight(
  input: CreateBodyWeightInput,
): Promise<BodyWeightEntry> {
  return apiRequest<BodyWeightEntry>("/body-weights", {
    method: "POST",
    body: input,
  });
}

export function createWorkout(input: CreateWorkoutInput): Promise<Workout> {
  return apiRequest<Workout>("/workouts", { method: "POST", body: input });
}

export function listWorkouts(
  params: ListWorkoutsParams = {},
): Promise<PaginatedWorkouts> {
  const parts: string[] = [];
  if (params.from) {
    parts.push(`from=${encodeURIComponent(params.from)}`);
  }
  if (params.to) {
    parts.push(`to=${encodeURIComponent(params.to)}`);
  }
  if (params.page !== undefined) {
    parts.push(`page=${params.page}`);
  }
  if (params.limit !== undefined) {
    parts.push(`limit=${params.limit}`);
  }
  const query = parts.length > 0 ? `?${parts.join("&")}` : "";
  return apiRequest<PaginatedWorkouts>(`/workouts${query}`);
}

export function getWorkout(id: string): Promise<WorkoutDetail> {
  return apiRequest<WorkoutDetail>(`/workouts/${encodeURIComponent(id)}`);
}

export function updateWorkout(
  id: string,
  input: UpdateWorkoutInput,
): Promise<Workout> {
  return apiRequest<Workout>(`/workouts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteWorkout(id: string): Promise<void> {
  return apiRequest<void>(`/workouts/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function addWorkoutSet(
  workoutId: string,
  input: CreateSetInput,
): Promise<WorkoutSet> {
  return apiRequest<WorkoutSet>(
    `/workouts/${encodeURIComponent(workoutId)}/sets`,
    { method: "POST", body: input },
  );
}

export function updateWorkoutSet(
  id: string,
  input: UpdateSetInput,
): Promise<WorkoutSet> {
  return apiRequest<WorkoutSet>(`/sets/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteWorkoutSet(id: string): Promise<void> {
  return apiRequest<void>(`/sets/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function finishWorkout(
  workoutId: string,
  input: FinishWorkoutInput = {},
): Promise<FinishResult> {
  return apiRequest<FinishResult>(
    `/workouts/${encodeURIComponent(workoutId)}/finish`,
    { method: "POST", body: input },
  );
}

export async function getExercises(): Promise<Exercise[]> {
  const response = await apiRequest<ExerciseListResponse>("/exercises");
  return response.data;
}

export function createExercise(input: CreateExerciseInput): Promise<Exercise> {
  return apiRequest<Exercise>("/exercises", { method: "POST", body: input });
}

export function updateExercise(
  id: string,
  input: UpdateExerciseInput,
): Promise<Exercise> {
  return apiRequest<Exercise>(`/exercises/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteExercise(id: string): Promise<void> {
  return apiRequest<void>(`/exercises/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
