import { NextRequest, NextResponse } from "next/server";
import { getAdmin } from "@/lib/firebaseAdmin";
import { todayDateKey } from "@/lib/dateKey";
import { monitorConfig } from "@/lib/config";
import {
  parseTelemetrySummary,
  parseUsageSummary,
  readGzipJsonLines,
  type UsageEvent,
  type TelemetryEvent,
} from "@/lib/detailParsers";

type UserDetailResponse = {
  userId: string;
  dateKey: string;
  profile: {
    name: string | null;
    age: number | null;
    gender: string | null;
    updatedAtMs: number | null;
  };
  currentAlarm: {
    time: string | null;
    alarmName: string | null;
    snoozeEnabled: boolean | null;
    snoozeInterval: number | null;
    snoozeMaxCount: number | null;
    updatedAtMs: number | null;
  } | null;
  survey: {
    exists: boolean;
    nextGoal: string | null;
    updatedAtMs: number | null;
  };
  telemetry: ReturnType<typeof parseTelemetrySummary>;
  usage: ReturnType<typeof parseUsageSummary>;
};

const readProfile = async (uid: string) => {
  const { db } = getAdmin();
  const c = monitorConfig.users;

  const snap = await db
    .collection(c.collection)
    .doc(uid)
    .collection(c.experimentSubcollection)
    .doc(c.experimentInfoDocId)
    .get();

  if (!snap.exists) {
    return {
      name: null,
      age: null,
      gender: null,
      updatedAtMs: null,
    };
  }

  const data = snap.data() as Record<string, unknown>;
  const f = c.profileFields;

  return {
    name: (data[f.name] as string | undefined) ?? null,
    age: (data[f.age] as number | undefined) ?? null,
    gender: (data[f.gender] as string | undefined) ?? null,
    updatedAtMs: (data[f.updatedAtMs] as number | undefined) ?? null,
  };
};

const readSurvey = async (uid: string, dateKey: string) => {
  const { db } = getAdmin();
  const s = monitorConfig.survey;

  const snap = await db
    .collection("users")
    .doc(uid)
    .collection(s.subcollection)
    .doc(dateKey)
    .get();

  if (!snap.exists) {
    return {
      exists: false,
      nextGoal: null,
      updatedAtMs: null,
    };
  }

  const data = snap.data() as Record<string, unknown>;

  return {
    exists: true,
    nextGoal: (data[s.fields.nextGoal] as string | undefined) ?? null,
    updatedAtMs: (data[s.fields.updatedAtMs] as number | undefined) ?? null,
  };
};

const readCurrentAlarmSnapshot = async (uid: string) => {
  const { db } = getAdmin();

  const snap = await db
    .collection("users")
    .doc(uid)
    .collection("monitor")
    .doc("current_state")
    .get();

  if (!snap.exists) {
    return null;
  }

  const data = snap.data() as Record<string, unknown>;
  const alarm = (data.alarm as Record<string, unknown> | undefined) ?? null;

  if (!alarm) {
    return null;
  }

  return {
    time: (alarm.time as string | undefined) ?? null,
    alarmName: (alarm.alarmName as string | undefined) ?? null,
    snoozeEnabled: (alarm.snoozeEnabled as boolean | undefined) ?? null,
    snoozeInterval: (alarm.snoozeInterval as number | undefined) ?? null,
    snoozeMaxCount: (alarm.snoozeMaxCount as number | undefined) ?? null,
    updatedAtMs: (alarm.updatedAtMs as number | undefined) ?? null,
  };
};

const readTelemetryEvents = async (
  uid: string,
  dateKey: string
): Promise<TelemetryEvent[]> => {
  const { storage } = getAdmin();
  const bucket = storage.bucket();

  const path = monitorConfig.storagePaths.telemetry(uid, dateKey);
  const file = bucket.file(path);
  const [exists] = await file.exists();

  if (!exists) {
    return [];
  }

  const [buffer] = await file.download();
  return readGzipJsonLines<TelemetryEvent>(buffer);
};

const readUsageEvents = async (
  uid: string,
  dateKey: string
): Promise<UsageEvent[]> => {
  const { storage } = getAdmin();
  const bucket = storage.bucket();

  const path = monitorConfig.storagePaths.usage(uid, dateKey);
  const file = bucket.file(path);
  const [exists] = await file.exists();

  if (!exists) {
    return [];
  }

  const [buffer] = await file.download();
  return readGzipJsonLines<UsageEvent>(buffer);
};

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ uid: string }> }
) {
  try {
    const { uid } = await context.params;
    const dateKey =
      req.nextUrl.searchParams.get("dateKey")?.trim() || todayDateKey();

    const [profile, survey, currentAlarm, telemetryEvents, usageEvents] =
      await Promise.all([
        readProfile(uid),
        readSurvey(uid, dateKey),
        readCurrentAlarmSnapshot(uid),
        readTelemetryEvents(uid, dateKey),
        readUsageEvents(uid, dateKey),
      ]);

    const telemetry = parseTelemetrySummary(telemetryEvents);
    const usage = parseUsageSummary(usageEvents);

    const response: UserDetailResponse = {
      userId: uid,
      dateKey,
      profile,
      currentAlarm,
      survey,
      telemetry,
      usage,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("[user detail route] failed", error);

    return NextResponse.json(
      {
        message: "Failed to load user detail.",
      },
      { status: 500 }
    );
  }
}