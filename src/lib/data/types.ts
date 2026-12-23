import type {
  ActivityDay,
  BodyWeightEntry,
  CreateBodyWeightInput,
  CreateExerciseInput,
  CreateSetInput,
  CreateSplitInput,
  CreateWorkoutInput,
  Exercise,
  FinishResult,
  FinishWorkoutInput,
  ListWorkoutsParams,
  PaginatedWorkouts,
  Split,
  TrackingType,
  UpdateExerciseInput,
  UpdateSetInput,
  UpdateSplitInput,
  UpdateWorkoutInput,
  Workout,
  WorkoutDetail,
  WorkoutSet,
} from "@/lib/api";

export type ActiveExerciseSnapshot = {
  id: string;
  name: string;
  trackingType: TrackingType;
};

export type ActiveWorkoutSnapshot = {
  workoutId: string;
  performedAt: string;
  startedAtMs: number;
  pausedTotalMs: number;
  pausedAtMs: number | null;
  exercises: ActiveExerciseSnapshot[];
};

/**
 * Data access boundary used by hooks and screens.
 *
 * Native uses the SQLite-backed local-first store (`store.native.ts`) with a
 * background sync engine. Web keeps using the HTTP API directly (`store.ts`).
 */
export interface DataStore {
  /** Prepare storage for the signed-in user before any query runs. */
  prepareUser(userId: string): Promise<void>;

  listSplits(): Promise<Split[]>;
  createSplit(input: CreateSplitInput): Promise<Split>;
  updateSplit(id: string, input: UpdateSplitInput): Promise<Split>;
  deleteSplit(id: string): Promise<void>;

  listExercises(): Promise<Exercise[]>;
  createExercise(input: CreateExerciseInput): Promise<Exercise>;
  updateExercise(id: string, input: UpdateExerciseInput): Promise<Exercise>;
  deleteExercise(id: string): Promise<void>;

  listWorkouts(params: ListWorkoutsParams): Promise<PaginatedWorkouts>;
  getWorkout(id: string): Promise<WorkoutDetail | null>;
  createWorkout(input: CreateWorkoutInput): Promise<Workout>;
  updateWorkout(id: string, input: UpdateWorkoutInput): Promise<Workout>;
  deleteWorkout(id: string): Promise<void>;
  addWorkoutSet(workoutId: string, input: CreateSetInput): Promise<WorkoutSet>;
  updateWorkoutSet(id: string, input: UpdateSetInput): Promise<WorkoutSet>;
  deleteWorkoutSet(id: string): Promise<void>;
  finishWorkout(
    workoutId: string,
    input?: FinishWorkoutInput,
  ): Promise<FinishResult>;
  computeFinishResult(workoutId: string): Promise<FinishResult | null>;

  getActivity(from: string, to: string): Promise<ActivityDay[]>;

  listBodyWeights(): Promise<BodyWeightEntry[]>;
  createBodyWeight(input: CreateBodyWeightInput): Promise<BodyWeightEntry>;

  loadActiveWorkout(): Promise<ActiveWorkoutSnapshot | null>;
  saveActiveWorkout(state: ActiveWorkoutSnapshot | null): Promise<void>;
}
