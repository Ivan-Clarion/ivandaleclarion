import { ImageResponse } from "next/og";
import { PROFILE } from "@/data/portfolio";
import { getSiteUrl } from "@/lib/siteUrl";

export const alt = `${PROFILE.name} — Full-Stack Software Engineer Portfolio`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const host = getSiteUrl().replace(/^https?:\/\//, "");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0b0b0c 0%, #16161a 55%, #0b0b0c 100%)",
          color: "#f5f5f5",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "9999px",
                backgroundColor: "#ffffff",
                color: "#0b0b0c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 800,
                letterSpacing: "-0.04em",
              }}
            >
              {"</>"}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                {PROFILE.name}
              </span>
              <span
                style={{
                  fontSize: "15px",
                  color: "#a1a1aa",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  marginTop: "2px",
                }}
              >
                Full-Stack Software Engineer
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: "9999px",
              border: "1px solid rgba(255,255,255,0.18)",
              backgroundColor: "rgba(255,255,255,0.06)",
              fontSize: "18px",
              color: "#d4d4d8",
            }}
          >
            {host}
          </div>
        </div>

        {/* Center headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "52px",
              fontWeight: 700,
              lineHeight: 1.14,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            {PROFILE.headline}
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.45,
              color: "#a1a1aa",
              maxWidth: "880px",
            }}
          >
            {PROFILE.bio}
          </div>
        </div>

        {/* Bottom tech pills */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          {PROFILE.coreStack.slice(0, 6).map((tech) => (
            <div
              key={tech}
              style={{
                display: "flex",
                padding: "10px 20px",
                borderRadius: "9999px",
                border: "1px solid rgba(255,255,255,0.16)",
                backgroundColor: "rgba(255,255,255,0.08)",
                fontSize: "18px",
                fontWeight: 500,
                color: "#f5f5f5",
              }}
            >
              {tech}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
