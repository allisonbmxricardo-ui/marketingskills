# Remotion

Open-source React-based framework for creating videos programmatically. Write React components, render to MP4. Supports local rendering and cloud-scale rendering via Remotion Lambda (AWS).

## Capabilities

| Integration | Available | Notes |
|-------------|-----------|-------|
| API | - | Library, not a hosted service |
| MCP | - | - |
| CLI | Yes | `npx remotion` |
| SDK | Yes | React/TypeScript packages |
| Lambda | Yes | AWS Lambda for cloud rendering at scale |

## Why Remotion

- **React-native**: If you already use React, video components feel natural
- **Spring physics**: Built-in `spring()` and `interpolate()` for smooth animations
- **Data-driven**: Pass props to components for templated, batch video production
- **Lambda scale**: Render thousands of videos in parallel via Remotion Lambda (AWS)
- **Active ecosystem**: Large community, many pre-built templates and components

## Install

```bash
# Create a new Remotion project
npx create-video@latest

# Or add to existing React project
npm install remotion @remotion/player
```

Requires: Node.js 18+, React 18+

## Project Structure

```
my-video/
├── src/
│   ├── Root.tsx          # Registers compositions
│   ├── MyVideo.tsx       # Main video component
│   └── index.ts          # Entry point
├── public/               # Static assets
└── remotion.config.ts    # Config (optional)
```

## Quick Start

```tsx
// src/MyVideo.tsx
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from "remotion";

export const MyVideo: React.FC<{ title: string; subtitle: string }> = ({
  title,
  subtitle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = spring({ frame, fps, from: 0, to: 1, durationInFrames: 30 });

  return (
    <AbsoluteFill style={{ background: "#000", color: "#fff", justifyContent: "center", alignItems: "center" }}>
      <h1 style={{ opacity, fontSize: 64 }}>{title}</h1>
      <p style={{ fontSize: 32, color: "#aaa" }}>{subtitle}</p>
    </AbsoluteFill>
  );
};
```

```tsx
// src/Root.tsx
import { Composition } from "remotion";
import { MyVideo } from "./MyVideo";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="MyVideo"
      component={MyVideo}
      durationInFrames={150}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ title: "Hello World", subtitle: "Built with Remotion" }}
    />
  </>
);
```

```bash
# Preview in browser
npx remotion studio

# Render to file
npx remotion render MyVideo output.mp4
```

## Core Concepts

### useCurrentFrame

Returns the current frame number (0-indexed). Use it to drive all animations.

```tsx
const frame = useCurrentFrame(); // 0, 1, 2, ... durationInFrames-1
```

### useVideoConfig

Returns composition settings: `fps`, `width`, `height`, `durationInFrames`.

```tsx
const { fps, width, height, durationInFrames } = useVideoConfig();
```

### Sequence

Offsets and clips child components in time. Essential for multi-part compositions.

```tsx
import { Sequence } from "remotion";

// Show title at frame 0 for 60 frames, then features starting at frame 60
<AbsoluteFill>
  <Sequence from={0} durationInFrames={60}>
    <TitleSlide />
  </Sequence>
  <Sequence from={60}>
    <FeaturesSlide />
  </Sequence>
</AbsoluteFill>
```

### spring() and interpolate()

The two key animation primitives:

```tsx
import { spring, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

const frame = useCurrentFrame();
const { fps } = useVideoConfig();

// Spring: physics-based, smooth arrival
const scale = spring({ frame, fps, from: 0, to: 1, durationInFrames: 30 });

// Interpolate: map frame range to value range
const opacity = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: "clamp" });
const translateY = interpolate(frame, [0, 20], [50, 0], { extrapolateRight: "clamp" });
```

### staticFile()

Reference assets from the `public/` folder:

```tsx
import { staticFile, Img, Audio, Video } from "remotion";

<Img src={staticFile("logo.png")} />
<Audio src={staticFile("bgmusic.mp3")} />
```

## Common Marketing Templates

### Product Announcement

```tsx
export const ProductAnnouncement: React.FC<{
  productName: string;
  tagline: string;
  features: string[];
}> = ({ productName, tagline, features }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleOpacity = spring({ frame, fps, from: 0, to: 1, durationInFrames: 20 });

  return (
    <AbsoluteFill style={{ background: "linear-gradient(135deg, #1a1a2e, #16213e)", color: "#fff" }}>
      <Sequence from={0} durationInFrames={60}>
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
          <h1 style={{ opacity: titleOpacity, fontSize: 72 }}>{productName}</h1>
          <p style={{ fontSize: 32, color: "#aaa" }}>{tagline}</p>
        </AbsoluteFill>
      </Sequence>
      {features.map((feature, i) => (
        <Sequence key={i} from={60 + i * 45} durationInFrames={45}>
          <FeatureSlide text={feature} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
```

### Testimonial Video

```tsx
export const Testimonial: React.FC<{
  quote: string;
  author: string;
  company: string;
  avatar?: string;
}> = ({ quote, author, company, avatar }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#fff", justifyContent: "center", alignItems: "center", padding: 80 }}>
      <blockquote style={{ opacity, fontSize: 36, fontStyle: "italic", textAlign: "center" }}>
        "{quote}"
      </blockquote>
      <p style={{ marginTop: 40, fontWeight: "bold" }}>— {author}, {company}</p>
    </AbsoluteFill>
  );
};
```

### Stats/Metrics Reveal

```tsx
export const MetricReveal: React.FC<{ value: string; label: string }> = ({ value, label }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scale = spring({ frame, fps, from: 0.5, to: 1, durationInFrames: 20 });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", background: "#000", color: "#fff" }}>
      <div style={{ transform: `scale(${scale})`, textAlign: "center" }}>
        <p style={{ fontSize: 120, fontWeight: "bold", margin: 0 }}>{value}</p>
        <p style={{ fontSize: 40, color: "#888" }}>{label}</p>
      </div>
    </AbsoluteFill>
  );
};
```

## Batch Rendering (Data-Driven Videos)

Render many videos from a single template using the `@remotion/renderer` Node.js API:

```typescript
import { renderMedia, selectComposition } from "@remotion/renderer";
import { bundle } from "@remotion/bundler";

const bundled = await bundle({ entryPoint: "./src/index.ts" });

const leads = [
  { name: "Alice", company: "Acme Corp" },
  { name: "Bob", company: "Widget Co" },
];

for (const lead of leads) {
  const composition = await selectComposition({
    serveUrl: bundled,
    id: "PersonalizedOutreach",
    inputProps: lead,
  });

  await renderMedia({
    composition,
    serveUrl: bundled,
    codec: "h264",
    outputLocation: `output/${lead.name.toLowerCase()}.mp4`,
  });
}
```

## Remotion Lambda (Cloud Rendering)

Render videos at scale using AWS Lambda — parallel rendering, no local compute needed.

### Setup

```bash
npm install @remotion/lambda
npx remotion lambda policies print   # Review IAM policies needed
npx remotion lambda policies validate # Check your AWS credentials have correct permissions
npx remotion lambda sites create --site-name=my-video
npx remotion lambda functions deploy --memory=2048 --timeout=240 --region=us-east-1
```

### Render via Lambda

```typescript
import { renderMediaOnLambda, getRenderProgress } from "@remotion/lambda/client";

const { renderId, bucketName } = await renderMediaOnLambda({
  region: "us-east-1",
  functionName: "remotion-render-4-0-0-mem2048mb-disk2048mb-240sec",
  serveUrl: "https://remotionlambda-xxxx.s3.us-east-1.amazonaws.com/sites/my-video/index.html",
  composition: "MyVideo",
  inputProps: { title: "Hello", subtitle: "From Lambda" },
  codec: "h264",
  imageFormat: "jpeg",
});

// Poll for progress
let progress;
do {
  progress = await getRenderProgress({ renderId, bucketName, region: "us-east-1", functionName: "..." });
  console.log(`${Math.round(progress.overallProgress * 100)}%`);
} while (!progress.done);

console.log("Output:", progress.outputFile);
```

## Aspect Ratios

| Platform | Width | Height | Ratio | Composition Setup |
|----------|-------|--------|-------|-------------------|
| TikTok/Reels/Shorts | 1080 | 1920 | 9:16 | `width={1080} height={1920}` |
| YouTube | 1920 | 1080 | 16:9 | `width={1920} height={1080}` |
| Instagram Feed | 1080 | 1080 | 1:1 | `width={1080} height={1080}` |
| Instagram Feed (4:5) | 1080 | 1350 | 4:5 | `width={1080} height={1350}` |
| LinkedIn | 1920 | 1080 | 16:9 | `width={1920} height={1080}` |

## Remotion vs. Hyperframes

| Factor | Remotion | Hyperframes |
|--------|----------|-------------|
| Language | React/TypeScript | HTML/CSS/JS |
| Agent compatibility | Good (needs React) | Better (plain HTML) |
| Animation | Spring physics, interpolate | CSS transitions/keyframes |
| Cloud rendering | Lambda (AWS) | Not built-in |
| License | Company license for commercial | Apache 2.0 (free) |
| Ecosystem | Mature, large community | New, growing |

**Use Remotion when:** Complex animations needed, team already uses React, need AWS Lambda for massive batch scale, want access to the larger Remotion ecosystem and templates.

**Use Hyperframes when:** AI agent is generating the video content, simple slide-based animations, cost-sensitive, no existing React infrastructure.

## Licensing

Remotion uses a **company license** model:
- **Free**: Individual developers, open-source projects, evaluation
- **Company license required**: If your company has 3+ developers or >$1M revenue — see [remotion.dev/license](https://www.remotion.dev/license)

## Relevant Skills

- video
- social-content
- ad-creative
