import { useWindowDimensions } from "react-native";
import { Canvas, RadialGradient, Rect, vec } from "@shopify/react-native-skia";
import { useTheme } from "./ThemeContext";

/**
 * A-gece arka planı: radyal "kıraathane ışığı" gradyanı.
 * Kulüp temasında ceviz -> koyu kahve geçişi, gündüzde ince krem hale.
 * Ekranların ilk çocuğu olarak absolute konumlanır; içeriğin altında kalır.
 */
export function Backdrop() {
  const { mode } = useTheme();
  const { width, height } = useWindowDimensions();

  const isClub = mode === "club";
  const radius = Math.max(width, height) * 1.05;
  const center = vec(width * 0.5, height * 0.3);
  const colors = isClub
    ? ["#51311A", "#1B110A", "#0B0705"]
    : ["#FCF7EC", "#F4EBD9", "#E9DCC2"];

  return (
    <Canvas style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
      <Rect x={0} y={0} width={width} height={height}>
        <RadialGradient c={center} r={radius} colors={colors} />
      </Rect>
    </Canvas>
  );
}
