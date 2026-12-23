import { loadActiveWorkout, saveActiveWorkout } from "@/lib/db/active-workout";
import * as bodyWeightsDb from "@/lib/db/body-weights";
import { openDatabaseForUser } from "@/lib/db/database";
import * as exercisesDb from "@/lib/db/exercises";
import * as splitsDb from "@/lib/db/splits";
import * as workoutsDb from "@/lib/db/workouts";
import type { DataStore } from "@/lib/data/types";

/**
 * Native data store: SQLite is the source of truth. Every write lands locally
 * immediately and marks the row dirty for the background sync engine.
 */
export const dataStore: DataStore = {
  prepareUser(userId) {
    return openDatabaseForUser(userId);
  },

  listSplits: splitsDb.listSplits,
  createSplit: splitsDb.createSplit,
  updateSplit: splitsDb.updateSplit,
  deleteSplit: splitsDb.deleteSplit,

  listExercises: exercisesDb.listExercises,
  createExercise: exercisesDb.createExercise,
  updateExercise: exercisesDb.updateExercise,
  deleteExercise: exercisesDb.deleteExercise,

  listWorkouts: workoutsDb.listWorkouts,
  getWorkout: workoutsDb.getWorkout,
  createWorkout: workoutsDb.createWorkout,
  updateWorkout: workoutsDb.updateWorkout,
  deleteWorkout: workoutsDb.deleteWorkout,
  addWorkoutSet: workoutsDb.addWorkoutSet,
  updateWorkoutSet: workoutsDb.updateWorkoutSet,
  deleteWorkoutSet: workoutsDb.deleteWorkoutSet,
  finishWorkout: workoutsDb.finishWorkout,
  computeFinishResult: workoutsDb.computeFinishResult,
  getActivity: workoutsDb.getActivity,

  listBodyWeights: bodyWeightsDb.listBodyWeights,
  createBodyWeight: bodyWeightsDb.createBodyWeight,

  loadActiveWorkout,
  saveActiveWorkout,
};
