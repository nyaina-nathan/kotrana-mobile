import Feather from "@expo/vector-icons/Feather";
import { Image } from "expo-image";
import { useState } from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useTheme } from "@/theme/theme-provider";

type ExerciseImageProps = {
  uri: string | null;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
};

export function ExerciseImage({
  uri,
  accessibilityLabel,
  style,
  iconSize = 28,
}: ExerciseImageProps) {
  const { palette } = useTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const showPlaceholder = !uri || failedUri === uri;

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: palette.surface,
          borderColor: palette.ruleSoft,
        },
        style,
      ]}
    >
      {showPlaceholder ? (
        <Feather name="image" size={iconSize} color={palette.inkSubtle} />
      ) : (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={140}
          accessibilityLabel={accessibilityLabel}
          onError={() => setFailedUri(uri)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
  },
});
