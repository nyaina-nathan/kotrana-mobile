import { ApiError, NetworkError } from "@/lib/api";

export function exerciseErrorMessage(error: unknown): string {
  if (error instanceof NetworkError) {
    return "You're offline. Connect to the internet and try again.";
  }
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "That item is no longer available.";
    }
    return error.messages.join(" ");
  }
  return error instanceof Error && error.message
    ? error.message
    : "Something went wrong. Try again.";
}
