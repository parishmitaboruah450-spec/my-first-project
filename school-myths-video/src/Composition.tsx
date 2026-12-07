import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ─── Timing (frames at 30fps) ───────────────────────────────────────────────
const FPS = 30;
const HOOK_DURATION = 3 * FPS;       // 0–90
const FACT_DURATION = 7 * FPS;       // 210 frames each
const CTA_DURATION = 4 * FPS;        // 120 frames

// Scene start frames
const SCENE_HOOK = 0;
const SCENE_F1 = HOOK_DURATION;                        // 90
const SCENE_F2 = SCENE_F1 + FACT_DURATION;             // 300
const SCENE_F3 = SCENE_F2 + FACT_DURATION;             // 510
const SCENE_F4 = SCENE_F3 + FACT_DURATION;             // 720
const SCENE_F5 = SCENE_F4 + FACT_DURATION;             // 930
const SCENE_CTA = SCENE_F5 + FACT_DURATION;            // 1140

// ─── Colours ────────────────────────────────────────────────────────────────
const RED = "#CC0000";
const DARK_RED = "#8B0000";
const NAVY = "#07071A";
const YELLOW = "#FFD700";
const WHITE = "#FFFFFF";
const X_RED = "#FF2222";

// ─── Shared styles ──────────────────────────────────────────────────────────
const SAFE: React.CSSProperties = {
  paddingLeft: 80,
  paddingRight: 80,
  paddingTop: 100,
  paddingBottom: 100,
  boxSizing: "border-box",
};

const FONT_STACK = "'Impact', 'Arial Black', 'Haettenschweiler', sans-serif";

// ─── Hook scene (0–3 s) ─────────────────────────────────────────────────────
const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const line1Progress = spring({ frame, fps, config: { damping: 14, mass: 0.6 } });
  const line2Progress = spring({ frame: frame - 10, fps, config: { damping: 12, mass: 0.8 } });
  const emojiProgress = spring({ frame: frame - 20, fps, config: { damping: 8, mass: 0.5 } });

  const line1Y = interpolate(line1Progress, [0, 1], [120, 0]);
  const line2Y = interpolate(line2Progress, [0, 1], [140, 0]);
  const emojiScale = interpolate(emojiProgress, [0, 1], [0, 1]);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, ${DARK_RED} 0%, ${RED} 100%)`,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        ...SAFE,
      }}
    >
      <div
        style={{
          transform: `translateY(${line1Y}px)`,
          opacity: line1Progress,
          fontFamily: FONT_STACK,
          fontSize: 130,
          fontWeight: 900,
          color: WHITE,
          textAlign: "center",
          lineHeight: 1,
          textTransform: "uppercase",
          letterSpacing: 2,
          textShadow: "0 6px 24px rgba(0,0,0,0.6)",
        }}
      >
        YOUR TEACHER
      </div>

      <div
        style={{
          transform: `translateY(${line2Y}px)`,
          opacity: line2Progress,
          fontFamily: FONT_STACK,
          fontSize: 130,
          fontWeight: 900,
          color: YELLOW,
          textAlign: "center",
          lineHeight: 1,
          textTransform: "uppercase",
          letterSpacing: 2,
          marginTop: 12,
          textShadow: "0 6px 24px rgba(0,0,0,0.6)",
        }}
      >
        LIED TO YOU
      </div>

      <div
        style={{
          transform: `scale(${emojiScale})`,
          fontSize: 110,
          marginTop: 32,
          lineHeight: 1,
        }}
      >
        🤯
      </div>
    </AbsoluteFill>
  );
};

// ─── Fact scene ─────────────────────────────────────────────────────────────
interface FactProps {
  myth: string;
  truth: string;
  truthLine2?: string;
  accentColor?: string;
}

const FactScene: React.FC<FactProps> = ({
  myth,
  truth,
  truthLine2,
  accentColor = X_RED,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // ❌ MYTH label slides in
  const mythProgress = spring({ frame, fps, config: { damping: 18, mass: 0.7 } });
  const mythY = interpolate(mythProgress, [0, 1], [80, 0]);

  // "WRONG" slams in
  const wrongProgress = spring({
    frame: frame - 18,
    fps,
    config: { damping: 10, mass: 1.1 },
  });
  const wrongScale = interpolate(wrongProgress, [0, 1], [0.4, 1]);
  const wrongOpacity = interpolate(wrongProgress, [0, 0.2], [0, 1]);

  // Truth text fades up
  const truthProgress = spring({
    frame: frame - 38,
    fps,
    config: { damping: 20, mass: 0.8 },
  });
  const truthY = interpolate(truthProgress, [0, 1], [60, 0]);

  const truth2Progress = spring({
    frame: frame - 50,
    fps,
    config: { damping: 20, mass: 0.8 },
  });
  const truth2Y = interpolate(truth2Progress, [0, 1], [60, 0]);

  // Subtle pulse on WRONG after it lands
  const pulse = interpolate(
    Math.sin((frame - 60) * 0.12),
    [-1, 1],
    [0.97, 1.03],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const wrongPulse = frame > 60 ? pulse : 1;

  return (
    <AbsoluteFill
      style={{
        background: NAVY,
        justifyContent: "center",
        alignItems: "flex-start",
        flexDirection: "column",
        ...SAFE,
      }}
    >
      {/* ❌ MYTH label */}
      <div
        style={{
          transform: `translateY(${mythY}px)`,
          opacity: mythProgress,
          display: "flex",
          alignItems: "center",
          gap: 18,
          marginBottom: 36,
        }}
      >
        <span style={{ fontSize: 72, lineHeight: 1 }}>❌</span>
        <div>
          <div
            style={{
              fontFamily: FONT_STACK,
              fontSize: 44,
              color: accentColor,
              fontWeight: 900,
              textTransform: "uppercase",
              letterSpacing: 3,
            }}
          >
            MYTH:
          </div>
          <div
            style={{
              fontFamily: FONT_STACK,
              fontSize: 68,
              color: WHITE,
              fontWeight: 900,
              textTransform: "uppercase",
              lineHeight: 1.05,
              textShadow: "0 4px 16px rgba(0,0,0,0.5)",
            }}
          >
            {myth}
          </div>
        </div>
      </div>

      {/* WRONG */}
      <div
        style={{
          transform: `scale(${wrongScale}) scale(${wrongPulse})`,
          opacity: wrongOpacity,
          fontFamily: FONT_STACK,
          fontSize: 160,
          color: accentColor,
          fontWeight: 900,
          letterSpacing: 6,
          lineHeight: 1,
          marginBottom: 36,
          textShadow: `0 0 60px ${accentColor}88`,
        }}
      >
        WRONG.
      </div>

      {/* Truth */}
      <div
        style={{
          transform: `translateY(${truthY}px)`,
          opacity: truthProgress,
          fontFamily: FONT_STACK,
          fontSize: 62,
          color: WHITE,
          fontWeight: 700,
          lineHeight: 1.3,
        }}
      >
        {truth}
      </div>

      {truthLine2 && (
        <div
          style={{
            transform: `translateY(${truth2Y}px)`,
            opacity: truth2Progress,
            fontFamily: FONT_STACK,
            fontSize: 62,
            color: YELLOW,
            fontWeight: 700,
            lineHeight: 1.3,
            marginTop: 8,
          }}
        >
          {truthLine2}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ─── CTA scene ───────────────────────────────────────────────────────────────
const CTAScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleProgress = spring({ frame, fps, config: { damping: 16, mass: 0.7 } });
  const arrowProgress = spring({ frame: frame - 15, fps, config: { damping: 10, mass: 0.6 } });

  const titleY = interpolate(titleProgress, [0, 1], [80, 0]);
  const arrowBounce = interpolate(
    Math.sin(frame * 0.18),
    [-1, 1],
    [-12, 12],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, #0A0A1A 0%, #1A0000 100%)`,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "column",
        gap: 40,
        ...SAFE,
      }}
    >
      <div
        style={{
          transform: `translateY(${titleY}px)`,
          opacity: titleProgress,
          fontFamily: FONT_STACK,
          fontSize: 100,
          color: WHITE,
          fontWeight: 900,
          textAlign: "center",
          textTransform: "uppercase",
          lineHeight: 1.1,
          textShadow: "0 4px 24px rgba(0,0,0,0.7)",
        }}
      >
        SUBSCRIBE{"\n"}
        <span style={{ color: YELLOW }}>FOR MORE</span>
      </div>

      <div
        style={{
          transform: `translateY(${arrowBounce}px) scale(${arrowProgress})`,
          opacity: arrowProgress,
          fontSize: 120,
          lineHeight: 1,
        }}
      >
        👇
      </div>

      <div
        style={{
          opacity: interpolate(frame, [20, 40], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          fontFamily: FONT_STACK,
          fontSize: 48,
          color: "#AAAAAA",
          textAlign: "center",
          fontWeight: 700,
          letterSpacing: 2,
        }}
      >
        NEW FACTS EVERY WEEK
      </div>
    </AbsoluteFill>
  );
};

// ─── Main video ──────────────────────────────────────────────────────────────
export const SchoolMythsVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <Sequence from={SCENE_HOOK} durationInFrames={HOOK_DURATION}>
        <HookScene />
      </Sequence>

      <Sequence from={SCENE_F1} durationInFrames={FACT_DURATION}>
        <FactScene
          myth="Columbus proved Earth was round"
          truth="Ancient Greeks did it in 240 BC —"
          truthLine2="1,700 years before Columbus."
        />
      </Sequence>

      <Sequence from={SCENE_F2} durationInFrames={FACT_DURATION}>
        <FactScene
          myth="Napoleon was really short"
          truth="He was 5ft 7in — perfectly average."
          truthLine2="It was British propaganda."
          accentColor="#FF4444"
        />
      </Sequence>

      <Sequence from={SCENE_F3} durationInFrames={FACT_DURATION}>
        <FactScene
          myth="Great Wall visible from space"
          truth="NASA astronauts confirmed:"
          truthLine2="it's too narrow. Impossible."
          accentColor="#FF2222"
        />
      </Sequence>

      <Sequence from={SCENE_F4} durationInFrames={FACT_DURATION}>
        <FactScene
          myth="We only use 10% of our brains"
          truth="Brain scans show nearly every"
          truthLine2="region active — even in sleep."
          accentColor="#FF3333"
        />
      </Sequence>

      <Sequence from={SCENE_F5} durationInFrames={FACT_DURATION}>
        <FactScene
          myth="Lightning never strikes twice ⚡"
          truth="The Empire State Building"
          truthLine2="is struck ~25 times per year."
          accentColor="#FF5500"
        />
      </Sequence>

      <Sequence from={SCENE_CTA} durationInFrames={CTA_DURATION}>
        <CTAScene />
      </Sequence>
    </AbsoluteFill>
  );
};
