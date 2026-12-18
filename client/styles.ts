import { Platform } from "react-native";

const web = Platform.OS === "web";

// "none" is valid on web only, so React Native's types do not list it.
export const bare = {
  borderWidth: 0,
  backgroundColor: "transparent",
  padding: 0,
  margin: 0,
  ...(web ? ({ outlineStyle: "none" } as unknown as { outlineWidth: number }) : {}),
} as const;
