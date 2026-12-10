import React, { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import {
  MIN_PASSWORD_LENGTH,
  checkCredentials,
  createAccount,
  readAccounts,
  saveAccounts,
  validateNewAccount,
  type Session,
  type StoredAccount,
} from "../lib/auth";
import { Icon, type IconName } from "./UI";

type Mode = "signin" | "signup";
type FieldName = "name" | "email" | "password" | "confirm";

// iOS Safari zooms into any input with text smaller than 16px and stays
// zoomed after sign-in, so every field uses 16px.
const INPUT_FONT_SIZE = 16;

export function LoginScreen({ onSignIn }: { onSignIn: (session: Session) => void }) {
  const { theme } = useTheme();
  const [mode, setMode] = useState<Mode>("signin");
  const [values, setValues] = useState<Record<FieldName, string>>({
    name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const accounts = useRef<StoredAccount[]>([]);
  const nameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  useEffect(() => {
    readAccounts(AsyncStorage).then((stored) => {
      accounts.current = stored;
    });
  }, []);

  // On the web, autofill and password managers can fill an input without
  // firing onChangeText, so read what is actually in the field at submit time.
  const read = (field: FieldName) => {
    if (Platform.OS !== "web") return values[field];
    const ref = { name: nameRef, email: emailRef, password: passwordRef, confirm: confirmRef }[field];
    const input = ref.current as (TextInput & { value?: string }) | null;
    return typeof input?.value === "string" ? input.value : values[field];
  };

  const update = (field: FieldName) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setError("");
  };

  const togglePassword = () => setPasswordVisible((visible) => !visible);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setPasswordVisible(false);
  };

  const signIn = () => {
    const session = checkCredentials(read("email"), read("password"), accounts.current);
    if (session) {
      setError("");
      onSignIn(session);
    } else {
      setError("Incorrect email or password. Please try again.");
    }
  };

  const signUp = async () => {
    const input = {
      name: read("name"),
      email: read("email"),
      password: read("password"),
      confirm: read("confirm"),
    };
    const problem = validateNewAccount(input, accounts.current);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    const account = createAccount(input);
    const next = [...accounts.current, account];
    try {
      await saveAccounts(AsyncStorage, next);
      accounts.current = next;
      onSignIn({ name: account.name, email: account.email });
    } catch {
      setError("Your account could not be saved on this device. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submit = mode === "signin" ? signIn : signUp;
  const fieldProps = (name: FieldName) => ({
    value: values[name],
    onChangeText: update(name),
    passwordVisible,
    onTogglePassword: togglePassword,
  });

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: 24,
          paddingTop: 40,
          paddingBottom: 40,
        }}
      >
        <View style={{ width: "100%" }}>
          <View style={{ alignItems: "center", marginBottom: 30 }}>
            <View
              style={{
                width: 66,
                height: 66,
                backgroundColor: theme.flameTileBackground,
                borderRadius: 19,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 15,
              }}
            >
              <Icon name="flame" color={theme.textOnFlameTile} size={37} />
            </View>
            <Text
              style={{ color: theme.text, fontSize: 29, letterSpacing: -0.8, fontWeight: "800" }}
            >
              Fireline
            </Text>
            <Text
              style={{
                color: theme.textSecondary,
                fontSize: 13,
                textAlign: "center",
                marginTop: 7,
              }}
            >
              Wildfire awareness for your area
            </Text>
          </View>

          <Text
            accessibilityRole="header"
            style={{
              color: theme.text,
              fontSize: 22,
              fontWeight: "700",
              letterSpacing: -0.4,
              marginBottom: 7,
            }}
          >
            {mode === "signin" ? "Sign in" : "Create an account"}
          </Text>
          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 13,
              lineHeight: 19,
              marginBottom: 22,
            }}
          >
            {mode === "signin"
              ? "Enter your email and password to continue."
              : "Your account is saved only on this device."}
          </Text>

          {mode === "signup" && (
            <Field
              key="signup-name"
              {...fieldProps("name")}
              inputRef={nameRef}
              onSubmitEditing={() => emailRef.current?.focus()}
              returnKeyType="next"
              label="Name"
              icon="person-outline"
              inputProps={{
                autoCapitalize: "words",
                placeholder: "Your name",
                textContentType: "name",
                autoComplete: "name",
              }}
            />
          )}
          <Field
            key={`${mode}-email`}
            {...fieldProps("email")}
            inputRef={emailRef}
            onSubmitEditing={() => passwordRef.current?.focus()}
            returnKeyType="next"
            label="Email address"
            icon="mail-outline"
            inputProps={{
              placeholder: "Enter your email",
              keyboardType: "email-address",
              textContentType: mode === "signin" ? "username" : "emailAddress",
              autoComplete: "email",
            }}
          />
          <Field
            key={`${mode}-password`}
            {...fieldProps("password")}
            inputRef={passwordRef}
            onSubmitEditing={() => (mode === "signup" ? confirmRef.current?.focus() : submit())}
            returnKeyType={mode === "signup" ? "next" : "go"}
            showToggle
            label="Password"
            icon="lock-closed-outline"
            inputProps={{
              placeholder:
                mode === "signin"
                  ? "Enter your password"
                  : `At least ${MIN_PASSWORD_LENGTH} characters`,
              textContentType: mode === "signin" ? "password" : "newPassword",
              autoComplete: mode === "signin" ? "current-password" : "new-password",
            }}
          />
          {mode === "signup" && (
            <Field
              key="signup-confirm"
              {...fieldProps("confirm")}
              inputRef={confirmRef}
              onSubmitEditing={() => submit()}
              returnKeyType="go"
              label="Confirm password"
              icon="lock-closed-outline"
              inputProps={{
                placeholder: "Re-enter your password",
                textContentType: "newPassword",
                autoComplete: "new-password",
              }}
            />
          )}

          {error ? (
            <Text
              accessibilityRole="alert"
              style={{
                color: theme.danger,
                fontSize: 13,
                lineHeight: 18,
                marginTop: -6,
                marginBottom: 14,
              }}
            >
              {error}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={mode === "signin" ? "Sign In" : "Create Account"}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={submit}
            style={({ pressed }) => ({
              minHeight: 52,
              borderRadius: 14,
              backgroundColor: theme.primary,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 9,
              opacity: pressed || busy ? 0.8 : 1,
            })}
          >
            <Text style={{ color: theme.textOnPrimary, fontSize: 15, fontWeight: "700" }}>
              {mode === "signin" ? "Sign In" : busy ? "Creating…" : "Create Account"}
            </Text>
            <Icon name="arrow-forward-outline" color={theme.textOnPrimary} size={18} />
          </Pressable>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              flexWrap: "wrap",
              marginTop: 20,
            }}
          >
            <Text style={{ color: theme.textSecondary, fontSize: 14 }}>
              {mode === "signin" ? "New to Fireline?" : "Already have an account?"}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mode === "signin" ? "Create an account" : "Sign in instead"}
              onPress={() => switchMode(mode === "signin" ? "signup" : "signin")}
              hitSlop={8}
              style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 6 }}
            >
              <Text style={{ color: theme.primary, fontSize: 14, fontWeight: "800" }}>
                {mode === "signin" ? "Create an account" : "Sign in"}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  icon,
  inputRef,
  onSubmitEditing,
  returnKeyType,
  value,
  onChangeText,
  passwordVisible,
  onTogglePassword,
  showToggle = false,
  inputProps,
}: {
  label: string;
  icon: IconName;
  inputRef: React.RefObject<TextInput | null>;
  onSubmitEditing: () => void;
  returnKeyType: "next" | "go";
  value: string;
  onChangeText: (value: string) => void;
  passwordVisible: boolean;
  onTogglePassword: () => void;
  showToggle?: boolean;
  inputProps: TextInputProps;
}) {
  const { theme } = useTheme();
  const isPassword = icon === "lock-closed-outline";
  return (
    <View>
      <Text style={{ color: theme.text, fontSize: 13, fontWeight: "600", marginBottom: 8 }}>
        {label}
      </Text>
      <View
        style={{
          borderWidth: 1,
          borderColor: theme.borderStrong,
          backgroundColor: theme.surface,
          borderRadius: 13,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 14,
          marginBottom: 18,
        }}
      >
        <Icon name={icon} color={theme.iconMuted} size={19} />
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={isPassword && !passwordVisible}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          {...(Platform.OS === "web" ? { defaultValue: "" } : { value })}
          onChangeText={onChangeText}
          placeholderTextColor={theme.textMuted}
          style={{
            minHeight: 52,
            flex: 1,
            fontSize: INPUT_FONT_SIZE,
            color: theme.text,
            paddingVertical: 12,
            marginLeft: 11,
          }}
          {...inputProps}
        />
        {showToggle && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? "Hide password" : "Show password"}
            onPress={onTogglePassword}
            hitSlop={10}
            style={{ padding: 5 }}
          >
            <Icon
              name={passwordVisible ? "eye-off-outline" : "eye-outline"}
              color={theme.iconMuted}
              size={20}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}
