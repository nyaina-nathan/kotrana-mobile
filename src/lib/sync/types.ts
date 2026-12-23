export type SyncEntity =
  | "exercise"
  | "split"
  | "workout"
  | "set"
  | "bodyWeight";

export type SyncOperation = "upsert" | "delete";

export type SyncPushChange = {
  entity: SyncEntity;
  id: string;
  op: SyncOperation;
  data?: Record<string, unknown> | null;
};

export type SyncPullChange = {
  seq: number;
  entity: SyncEntity;
  id: string;
  op: SyncOperation;
  data: Record<string, unknown> | null;
};

export type SyncRejectedChange = {
  entity: SyncEntity;
  id: string;
  code: string;
  message: string;
};

export type SyncRequest = {
  cursor: number;
  changes: SyncPushChange[];
};

export type SyncBuiltinExercise = {
  id: string;
  name: string;
  trackingType: "reps" | "duration";
};

export type SyncAcceptedChange = {
  entity: SyncEntity;
  id: string;
};

export type SyncResponse = {
  cursor: number;
  changes: SyncPullChange[];
  rejected: SyncRejectedChange[];
  accepted?: SyncAcceptedChange[];
  hasMore: boolean;
  builtinExercises?: SyncBuiltinExercise[];
};
