import React from "react";
import { Stack, router, usePathname } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AppProvider, useApp } from "../context/AppContext";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import { Icon, type IconName } from "../components/UI";
import { LoginScreen } from "../components/LoginScreen";
import { SignOutContext } from "../context/SignOutContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { readSession, saveSession, type Session } from "../lib/auth";
const tabs: {
  label: string;
  href: "/" | "/wildfire/map" | "/prepare/checklist" | "/prepare/shelters";
  icon: IconName;
}[] = [
  { label: "Home", href: "/", icon: "home-outline" },
  { label: "Map", href: "/wildfire/map", icon: "map-outline" },
  { label: "Prepare", href: "/prepare/checklist", icon: "create-outline" },
  { label: "Shelters", href: "/prepare/shelters", icon: "business-outline" },
];
function Shell() {
  // undefined = still checking storage; null = signed out.
  const [session, setSession] = React.useState<Session | null | undefined>(undefined);
  const signedIn = Boolean(session);
  React.useEffect(() => {
    let active = true;
    readSession(AsyncStorage).then((saved) => {
      if (active) setSession((current) => (current === undefined ? saved : current));
    });
    return () => {
      active = false;
    };
  }, []);
  const signIn = (next: Session) => {
    setSession(next);
    void saveSession(AsyncStorage, next);
  };
  const path = usePathname();
  const signOut = () => {
    router.replace("/");
    setSession(null);
    void saveSession(AsyncStorage, null);
  };
  const { storageError } = useApp();
  const { theme, storageError: themeStorageError } = useTheme();
  return (
    <SignOutContext.Provider value={signOut}>
    <View
      style={{
        flex: 1,
        backgroundColor: theme.mode === "dark" ? theme.backgroundAlt : "#E9EDEE",
        alignItems: "center",
      }}
    >
      <SafeAreaView
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 393,
          backgroundColor: theme.background,
        }}
      >
        <StatusBar style={theme.statusBar} />
        {signedIn && storageError && (
          <Text
            accessibilityRole="alert"
            style={{
              backgroundColor: theme.routeNoticeBackground,
              color: theme.routeNoticeText,
              padding: 12,
              fontSize: 12,
            }}
          >
            {storageError}
          </Text>
        )}
        {signedIn && themeStorageError && (
          <Text
            accessibilityRole="alert"
            style={{
              backgroundColor: theme.warningCardBackground,
              color: theme.warningCardText,
              padding: 12,
              fontSize: 12,
            }}
          >
            {themeStorageError}
          </Text>
        )}
        {session === undefined ? (
          <View style={{ flex: 1, backgroundColor: theme.background }} />
        ) : !signedIn ? (
          <LoginScreen onSignIn={signIn} />
        ) : (
          <>
            <View style={{ flex: 1 }}>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: theme.background },
                }}
              />
            </View>
            <View
              style={{
                flexDirection: "row",
                backgroundColor: theme.tabBarBackground,
                borderTopColor: theme.tabBarBorder,
                borderTopWidth: 1,
                paddingTop: 8,
                paddingBottom: 8,
              }}
            >
              {tabs.map((tab) => {
                const active =
                  tab.href === "/"
                    ? path === "/"
                    : tab.href === "/prepare/checklist"
                      ? path.startsWith("/prepare") &&
                        !path.includes("shelter") &&
                        !path.includes("directions")
                      : path.startsWith(tab.href);
                return (
                  <Pressable
                    key={tab.href}
                    accessibilityRole="tab"
                    accessibilityLabel={tab.label}
                    accessibilityState={{ selected: active }}
                    aria-selected={active}
                    onPress={() => router.navigate(tab.href)}
                    style={{
                      flex: 1,
                      alignItems: "center",
                      gap: 5,
                      paddingVertical: 8,
                      minHeight: 54,
                    }}
                  >
                    <Icon
                      name={tab.icon}
                      color={active ? theme.primary : theme.iconMuted}
                      size={22}
                    />
                    <Text
                      style={{
                        fontSize: 9,
                        fontWeight: active ? "700" : "500",
                        color: active ? theme.primary : theme.textMuted,
                      }}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </SafeAreaView>
    </View>
    </SignOutContext.Provider>
  );
}
export default function Layout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppProvider>
          <Shell />
        </AppProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
