import { ApiError, NetworkError, type LoginInput, type RegisterInput } from "@/lib/api";

export type AuthField = "displayName" | "email" | "password";
export type FieldErrors = Partial<Record<AuthField, string>>;

export type AuthFailure = {
  message: string | null;
  fields: FieldErrors;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(values: LoginInput): FieldErrors {
  const errors: FieldErrors = {};
  const email = values.email.trim();

  if (!email) {
    errors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.password) {
    errors.password = "Enter your password.";
  }

  return errors;
}

export function validateRegister(values: RegisterInput): FieldErrors {
  const errors = validateLogin(values);
  const displayName = values.displayName.trim();

  if (!displayName) {
    errors.displayName = "Enter a display name.";
  }

  if (values.password.length > 0 && values.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  }

  return errors;
}

export function hasFieldErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function firstErrorField(errors: FieldErrors): AuthField | null {
  const order: AuthField[] = ["displayName", "email", "password"];
  return order.find((field) => errors[field]) ?? null;
}

function humanizeServerMessage(raw: string): string {
  let text = raw.trim().replace(/^property\s+\w+\s+/, "");

  if (/^displayName\b/.test(text)) {
    text = `Display name${text.slice("displayName".length)}`;
  } else if (/^email\b/.test(text)) {
    text = `Email${text.slice("email".length)}`;
  } else if (/^password\b/.test(text)) {
    text = `Password${text.slice("password".length)}`;
  }

  if (/email.*(must be an email|valid email|invalid)/i.test(text)) {
    return "Enter a valid email address.";
  }
  if (/password.*(longer than or equal|at least 8|too short|min)/i.test(text)) {
    return "Use at least 8 characters.";
  }
  if (/display\s?name.*(empty|required|not be empty)/i.test(text)) {
    return "Enter a display name.";
  }

  const capitalized = text.charAt(0).toUpperCase() + text.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function fieldForMessage(message: string): AuthField | null {
  const lower = message.toLowerCase();
  if (lower.includes("displayname") || lower.includes("display name")) {
    return "displayName";
  }
  if (lower.includes("email")) {
    return "email";
  }
  if (lower.includes("password")) {
    return "password";
  }
  return null;
}

function failureFromValidationMessages(messages: string[]): AuthFailure {
  const fields: FieldErrors = {};
  const general: string[] = [];

  for (const raw of messages) {
    const field = fieldForMessage(raw);
    if (field && !fields[field]) {
      fields[field] = humanizeServerMessage(raw);
    } else if (!field) {
      general.push(humanizeServerMessage(raw));
    }
  }

  return {
    fields,
    message: general.length > 0 ? general.join(" ") : null,
  };
}

function genericMessageForStatus(status: number): string {
  if (status >= 500) {
    return "Something went wrong on our end. Try again in a moment.";
  }
  return "Something went wrong. Try again.";
}

export function getLoginFailure(error: unknown): AuthFailure {
  if (error instanceof NetworkError) {
    return {
      fields: {},
      message: "Can't reach the server. Check your connection and try again.",
    };
  }
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return {
        fields: {},
        message: "Email or password is incorrect.",
      };
    }
    if (error.status === 400) {
      const failure = failureFromValidationMessages(error.messages);
      return {
        fields: failure.fields,
        message: failure.message ?? "Check your details and try again.",
      };
    }
    return { fields: {}, message: genericMessageForStatus(error.status) };
  }
  return { fields: {}, message: "Something went wrong. Try again." };
}

export function getRegisterFailure(error: unknown): AuthFailure {
  if (error instanceof NetworkError) {
    return {
      fields: {},
      message: "Can't reach the server. Check your connection and try again.",
    };
  }
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return {
        fields: { email: "An account with this email already exists." },
        message: null,
      };
    }
    if (error.status === 400) {
      const failure = failureFromValidationMessages(error.messages);
      return {
        fields: failure.fields,
        message: failure.message ?? "Check your details and try again.",
      };
    }
    return { fields: {}, message: genericMessageForStatus(error.status) };
  }
  return { fields: {}, message: "Something went wrong. Try again." };
}

export function getSignOutFailure(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. You're still signed in.";
  }
  if (error instanceof ApiError && error.status >= 500) {
    return "Couldn't sign out right now. Try again.";
  }
  return "Couldn't sign out. Try again.";
}

export function getBootstrapFailure(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError && error.status >= 500) {
    return "The server isn't responding right now. Try again in a moment.";
  }
  return "Couldn't check your session. Try again.";
}
