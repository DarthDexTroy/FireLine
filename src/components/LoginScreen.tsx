import React, { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import { Icon } from "./UI";

// A single set of credentials for the classroom presentation. This is a
// client-side entry screen, not an account-authentication service.
const LOGIN_EMAIL = "demo@fireline.app";
const LOGIN_PASSWORD = "Fireline2026!";

export function LoginScreen({ onSignIn }: { onSignIn: () => void }) {
  const { theme } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState("");
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  // On the web, a browser or password manager can populate the visible input
  // without firing onChangeText. Read the actual input values at submit time.
  // On native, TextInput refs do not expose an HTML value, so use React state.
  const readValue = (ref: React.RefObject<TextInput | null>, stateValue: string) => {
    if (Platform.OS !== "web") return stateValue;
    const webInput = ref.current as (TextInput & { value?: string }) | null;
    return typeof webInput?.value === "string" ? webInput.value : stateValue;
  };

  const signIn = () => {
    const enteredEmail = readValue(emailRef, email).trim().toLowerCase();
    const enteredPassword = readValue(passwordRef, password).trim();
    if (
      enteredEmail === LOGIN_EMAIL &&
      enteredPassword === LOGIN_PASSWORD
    ) {
      setError("");
      onSignIn();
    } else {
      setError("Incorrect email or password. Please try again.");
    }
  };

  const inputStyle = {
    minHeight: 52,
    flex: 1,
    fontSize: 15,
    color: theme.text,
    paddingVertical: 12,
  };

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
          paddingTop: 48,
          paddingBottom: 48,
        }}
      >
        <View style={{ width: "100%", gap: 0 }}>
          <View style={{ alignItems: "center", marginBottom: 38 }}>
            <View
              style={{
                width: 66,
                height: 66,
                backgroundColor: theme.accent,
                borderRadius: 19,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 15,
              }}
            >
              <Icon name="flame" color={theme.textOnAccent} size={37} />
            </View>
            <Text
              style={{
                color: theme.text,
                fontSize: 29,
                letterSpacing: -0.8,
                fontWeight: "800",
              }}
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
            style={{
              color: theme.text,
              fontSize: 22,
              fontWeight: "700",
              letterSpacing: -0.4,
              marginBottom: 7,
            }}
          >
            Sign in
          </Text>
          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 13,
              lineHeight: 19,
              marginBottom: 25,
            }}
          >
            Enter your email and password to continue.
          </Text>

          <Text
            style={{ color: theme.text, fontSize: 13, fontWeight: "600", marginBottom: 8 }}
          >
            Email address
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
              marginBottom: 21,
            }}
          >
            <Icon name="mail-outline" color={theme.iconMuted} size={19} />
            <TextInput
              ref={emailRef}
              accessibilityLabel="Email address"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="username"
              autoComplete="email"
              returnKeyType="next"
              {...(Platform.OS === "web" ? { defaultValue: "" } : { value: email })}
              onChangeText={(value) => { setEmail(value); setError(""); }}
              placeholder="Enter your email"
              placeholderTextColor={theme.textMuted}
              style={[inputStyle, { marginLeft: 11 }]}
            />
          </View>

          <Text
            style={{ color: theme.text, fontSize: 13, fontWeight: "600", marginBottom: 8 }}
          >
            Password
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
              marginBottom: error ? 10 : 25,
            }}
          >
            <Icon name="lock-closed-outline" color={theme.iconMuted} size={19} />
            <TextInput
              ref={passwordRef}
              accessibilityLabel="Password"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry={!passwordVisible}
              textContentType="password"
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={signIn}
              {...(Platform.OS === "web" ? { defaultValue: "" } : { value: password })}
              onChangeText={(value) => { setPassword(value); setError(""); }}
              placeholder="Enter your password"
              placeholderTextColor={theme.textMuted}
              style={[inputStyle, { marginLeft: 11 }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={passwordVisible ? "Hide password" : "Show password"}
              onPress={() => setPasswordVisible((visible) => !visible)}
              hitSlop={10}
              style={{ padding: 5 }}
            >
              <Icon
                name={passwordVisible ? "eye-off-outline" : "eye-outline"}
                color={theme.iconMuted}
                size={20}
              />
            </Pressable>
          </View>

          {error ? (
            <Text
              accessibilityRole="alert"
              style={{ color: theme.danger, fontSize: 12, lineHeight: 18, marginBottom: 16 }}
            >
              {error}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign In"
            onPress={signIn}
            style={({ pressed }) => ({
              minHeight: 52,
              borderRadius: 14,
              backgroundColor: theme.primary,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 9,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Text style={{ color: theme.textOnPrimary, fontSize: 15, fontWeight: "700" }}>
              Sign In
            </Text>
            <Icon name="arrow-forward-outline" color={theme.textOnPrimary} size={18} />
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
