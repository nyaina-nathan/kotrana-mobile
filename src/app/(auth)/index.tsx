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
  getLoginFailure,
  hasFieldErrors,
  validateLogin,
  type AuthField,
  type FieldErrors,
} from "@/features/auth/validation";
import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

export default function LoginScreen() {
  const { palette } = useTheme();
  const { signIn, notice } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const focusField = (field: AuthField | null) => {
    if (field === "email") {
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

    const values = { email, password };
    const nextErrors = validateLogin(values);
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
      await signIn(values);
    } catch (error) {
      const failure = getLoginFailure(error);
      setErrors(failure.fields);
      setFormMessage(failure.message);
      focusField(firstErrorField(failure.fields));
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen
      eyebrow="01 / SIGN IN"
      title="Welcome back."
      description="Sign in to pick up where you left off."
      posterTitle={"SHOW UP.\nLOG IT.\nREPEAT."}
      posterNote="A clear record of every set, every session, and the progress between them."
      posterIndex="01 / 02"
      footer={
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: palette.inkMuted }]}>
            New here?
          </Text>
          <InlineLink
            label="Create an account"
            onPress={() => router.push("/register")}
            disabled={submitting}
            accessibilityHint="Opens the account registration screen"
          />
        </View>
      }
    >
      <View style={styles.form}>
        {formMessage ? (
          <Notice tone="error" message={formMessage} />
        ) : notice ? (
          <Notice tone="info" message={notice} />
        ) : null}

        <View style={styles.fields}>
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
            placeholder="Your password"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              clearFieldError("password");
            }}
            error={errors.password}
            secure
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            submitBehavior="submit"
            onSubmitEditing={() => void handleSubmit()}
            editable={!submitting}
          />
        </View>

        <PrimaryButton
          label="Sign in"
          loadingLabel="Signing in…"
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
