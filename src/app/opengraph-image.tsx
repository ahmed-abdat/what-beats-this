import { ImageResponse } from "next/og";
import { MARK_PATH } from "@/components/brand/logo";

export const alt = "What Beats This? — a live photo party game judged by AI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "0 96px",
        background:
          "radial-gradient(ellipse at 80% 30%, #2a2112 0%, #0d0b08 60%)",
        color: "#f6efe0",
        fontFamily: "serif",
      }}
    >
      <svg width="132" height="132" viewBox="0 0 48 48" fill="#e8b94a">
        <title>crown</title>
        <path fillRule="evenodd" d={MARK_PATH} />
      </svg>
      <div
        style={{
          fontSize: 104,
          fontWeight: 800,
          letterSpacing: -3,
          marginTop: 36,
        }}
      >
        What Beats This?
      </div>
      <div style={{ fontSize: 40, color: "#e8b94a", marginTop: 12 }}>
        Snap it. Beat it. Take the throne.
      </div>
      <div style={{ fontSize: 26, color: "#b9ae98", marginTop: 40 }}>
        One live throne · an AI judge · every phone in the room
      </div>
    </div>,
    size,
  );
}
