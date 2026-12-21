import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from "react-native";

import { AuthScreen } from "@/components/auth-screen";
import { InlineLink } from "@/components/inline-link";
import { Notice } from "@/components/notice";
import { PrimaryButton } from "@/components/primary-button";
import { TextField } from "@/components/text-field";
import { useAuth } from "@/features/auth/auth-provider";
import {
  firstErrorField,
  getRegisterFailure,
  hasFieldErrors,
  validateRegister,
  type AuthField,
  type FieldErrors,
} from "@/features/auth/validation";
import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

export default function RegisterScreen() {
  const { palette } = useTheme();
  const { signUp } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const displayNameRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const focusField = (field: AuthField | null) => {
    if (field === "displayName") {
      displayNameRef.current?.focus();
    } else if (field === "email") {
      emailRef.current?.focus();
    } else if (field === "password") {
      passwordRef.current?.focus();
    }
  };

  const clearFieldError = (field: AuthField) => {
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }
      return { ...current, [field]: undefined };
    });
    setFormMessage(null);
  };

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }

    const values = { displayName, email, password };
    const nextErrors = validateRegister(values);
    if (hasFieldErrors(nextErrors)) {
      setErrors(nextErrors);
      setFormMessage(null);
      focusField(firstErrorField(nextErrors));
      return;
    }

    setSubmitting(true);
    setErrors({});
    setFormMessage(null);

    try {
      const { autoSignedIn } = await signUp(values);
      if (!autoSignedIn) {
        router.replace("/");
        return;
      }
      // Success flips the auth guard, which replaces this screen with the
      // dashboard. Keep the button in its loading state until it unmounts.
    } catch (error) {
      const failure = getRegisterFailure(error);
      setErrors(failure.fields);
      setFormMessage(failure.message);
      focusField(firstErrorField(failure.fields));
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen
      eyebrow="02 / CREATE ACCOUNT"
      title="Start with one set."
      description="Create an account to keep a record of every workout."
      posterTitle={"START\nWHERE YOU\nARE."}
      posterNote="Built for the sessions you repeat. Simple records, clear progress."
      posterIndex="02 / 02"
      footer={
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: palette.inkMuted }]}>
            Already have an account?
          </Text>
          <InlineLink
            label="Sign in"
            onPress={() => router.replace("/")}
            disabled={submitting}
            accessibilityHint="Returns to the sign in screen"
          />
        </View>
      }
    >
      <View style={styles.form}>
        {formMessage ? <Notice tone="error" message={formMessage} /> : null}

        <View style={styles.fields}>
          <TextField
            ref={displayNameRef}
            label="Display name"
            placeholder="What should we call you?"
            value={displayName}
            onChangeText={(value) => {
              setDisplayName(value);
              clearFieldError("displayName");
            }}
            error={errors.displayName}
            autoCapitalize="words"
            autoCorrect={false}
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
            editable={!submitting}
          />

          <TextField
            ref={emailRef}
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              clearFieldError("email");
            }}
            error={errors.email}
            keyboardType="email-address"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!submitting}
          />

          <TextField
            ref={passwordRef}
            label="Password"
            placeholder="At least 8 characters"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              clearFieldError("password");
            }}
            error={errors.password}
            helper="At least 8 characters."
            secure
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            submitBehavior="submit"
            onSubmitEditing={() => void handleSubmit()}
            editable={!submitting}
          />
        </View>

        <PrimaryButton
          label="Create account"
          loadingLabel="Creating account…"
          loading={submitting}
          onPress={() => void handleSubmit()}
        />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: space.lg,
  },
  fields: {
    gap: space.sm,
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 6,
    rowGap: 0,
    marginTop: space.xl,
  },
  footerText: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 20,
  },
});
