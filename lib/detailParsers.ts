import zlib from "node:zlib";

export type TelemetryEvent = {
  UserId?: string;
  EventId?: string;
  DateKey?: string;
  timestampMs?: number;
  EventName?: string;
  payload?: Record<string, unknown>;
};

export type UsageEvent = {
  timestampMs?: number;
  packageName?: string;
  eventType?: string;
  [key: string]: unknown;
};

type OverlaySessionSummary = {
  overlaySessionId: string;
  target: string | null;
  shownAtMs: number | null;
  micTried: boolean;
  speechSucceeded: boolean;
  speechFailed: boolean;
  appUseClicked: boolean;
  appOpenedBeforeOverlay: string | null;
};

export const readGzipJsonLines = <T>(buffer: Buffer): T[] => {
  const text = zlib.gunzipSync(buffer).toString("utf-8");

  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as T);
};

export const parseTelemetrySummary = (events: TelemetryEvent[]) => {
  const sorted = [...events].sort(
    (a, b) => (a.timestampMs ?? 0) - (b.timestampMs ?? 0)
  );

  let alarmTriggered = false;
  let alarmTriggeredAtMs: number | null = null;

  const overlaySessions = new Map<string, OverlaySessionSummary>();
  let lastOpenedApp: string | null = null;

  for (const event of sorted) {
    const name = event.EventName;
    const payload = event.payload ?? {};
    const ts = event.timestampMs ?? null;

    if (name === "AlarmTriggered") {
      alarmTriggered = true;
      alarmTriggeredAtMs = ts;
      continue;
    }

    if (name === "AppOpened") {
      const pkg = (payload.package as string | undefined) ?? null;
      lastOpenedApp = pkg;
      continue;
    }

    if (name === "OverlayShown") {
      const sessionId =
        (payload.overlaySessionId as string | undefined) ?? "unknown";

      overlaySessions.set(sessionId, {
        overlaySessionId: sessionId,
        target: (payload.target as string | undefined) ?? null,
        shownAtMs: ts,
        micTried: false,
        speechSucceeded: false,
        speechFailed: false,
        appUseClicked: false,
        appOpenedBeforeOverlay: lastOpenedApp,
      });
      continue;
    }

    if (
      name === "SpeechUnlockStarted" ||
      name === "SpeechUnlockSucceeded" ||
      name === "SpeechUnlockFailed" ||
      name === "AppUseClicked"
    ) {
      const sessionId =
        (payload.overlaySessionId as string | undefined) ?? "unknown";

      const existing = overlaySessions.get(sessionId) ?? {
        overlaySessionId: sessionId,
        target: null,
        shownAtMs: null,
        micTried: false,
        speechSucceeded: false,
        speechFailed: false,
        appUseClicked: false,
        appOpenedBeforeOverlay: null,
      };

      if (name === "SpeechUnlockStarted") {
        existing.micTried = true;
      }
      if (name === "SpeechUnlockSucceeded") {
        existing.speechSucceeded = true;
      }
      if (name === "SpeechUnlockFailed") {
        existing.speechFailed = true;
      }
      if (name === "AppUseClicked") {
        existing.appUseClicked = true;
      }

      overlaySessions.set(sessionId, existing);
    }
  }

  return {
    totalEvents: sorted.length,
    alarmTriggered,
    alarmTriggeredAtMs,
    overlayShown: overlaySessions.size > 0,
    overlaySessions: Array.from(overlaySessions.values()),
  };
};

export const parseUsageSummary = (events: UsageEvent[]) => {
  const packageCounts = new Map<string, number>();

  for (const event of events) {
    const pkg = event.packageName;
    if (!pkg) continue;

    packageCounts.set(pkg, (packageCounts.get(pkg) ?? 0) + 1);
  }

  const topPackages = Array.from(packageCounts.entries())
    .map(([packageName, count]) => ({ packageName, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    totalEvents: events.length,
    totalPackages: packageCounts.size,
    topPackages,
  };
};