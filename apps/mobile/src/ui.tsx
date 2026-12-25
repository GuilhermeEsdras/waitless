import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import light from "../generated/light.json";
import dark from "../generated/dark.json";

export const useTheme = () => (useColorScheme() === "dark" ? dark : light);

export function Screen({ children, called = false }: { children: ReactNode; called?: boolean }) {
  const c = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: called ? c.cobalt : c.bg }}>
      <StatusBar style={called || c === dark ? "light" : "dark"} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
          <View style={s.logo}>
            <Image source={require("../generated/icon.png")} style={{ width: 36, height: 36 }} />
            <Text style={[s.brand, { color: called ? c.white : c.fg }]}>waitless</Text>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Button({
  label,
  onPress,
  quiet,
  disabled,
  destructive,
}: {
  label: string;
  onPress: () => void;
  quiet?: boolean;
  disabled?: boolean;
  destructive?: boolean;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        {
          borderRadius: c.corner,
          backgroundColor: quiet ? "transparent" : c.accent,
          opacity: disabled ? 0.45 : pressed ? 0.68 : 1,
        },
      ]}
    >
      <Text style={[s.action, { color: destructive ? c.danger : quiet ? c.accent : c.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

export function Note({ children, error = false }: { children: ReactNode; error?: boolean }) {
  const c = useTheme();
  return (
    <Text accessibilityLiveRegion="polite" style={[s.note, { color: error ? c.danger : c.fgMuted }]}>
      {children}
    </Text>
  );
}

export function Pass({ children, stub, called = false }: { children: ReactNode; stub: ReactNode; called?: boolean }) {
  const c = useTheme();
  const cut = { backgroundColor: called ? c.cobalt : c.bg };
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: c.ticket,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: c.hairline,
      }}
    >
      <View style={s.panel}>{children}</View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={[s.notch, cut, { marginLeft: -12 }]} />
        <View style={{ flex: 1, borderWidth: 1, borderStyle: "dashed", borderColor: c.hairline }} />
        <View style={[s.notch, cut, { marginRight: -12 }]} />
      </View>
      <View style={s.panel}>{stub}</View>
    </View>
  );
}

export const s = StyleSheet.create({
  page: { flexGrow: 1, maxWidth: 520, width: "100%", alignSelf: "center", padding: 24, gap: 18, paddingBottom: 36 },
  logo: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 18 },
  brand: { fontSize: 26, fontWeight: "700", letterSpacing: -1.3 },
  headline: { fontSize: 40, fontWeight: "800", letterSpacing: -1.6 },
  title: { fontSize: 28, fontWeight: "700", letterSpacing: -0.7 },
  button: { minHeight: 52, justifyContent: "center", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12 },
  action: { textAlign: "center", fontSize: 17, fontWeight: "700" },
  panel: { gap: 12, padding: 22 },
  notch: { width: 24, height: 24, borderRadius: 12 },
  note: { fontSize: 16, lineHeight: 23 },
  number: { fontSize: 100, fontWeight: "800", letterSpacing: -4, textAlign: "center", fontVariant: ["tabular-nums"] },
  code: { fontSize: 27, fontWeight: "700", textAlign: "center", letterSpacing: 5, padding: 14, borderWidth: 1 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
});
