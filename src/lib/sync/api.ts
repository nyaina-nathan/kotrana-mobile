import { apiRequest } from "@/lib/api";
import type { SyncRequest, SyncResponse } from "@/lib/sync/types";

export function syncRequest(input: SyncRequest): Promise<SyncResponse> {
  return apiRequest<SyncResponse>("/sync", { method: "POST", body: input });
}
