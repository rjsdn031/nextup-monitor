import pLimit from "p-limit";
import { getAdmin } from "./firebaseAdmin";
import { monitorConfig } from "./config";
import { countGzipLines } from "./gzipCount";

export type UserRow = {
  userId: string;

  profile: {
    name: string | null;
    age: number | null;
    gender: string | null;
  };

  usage: {
    exists: boolean;
    eventCount: number | null;
  };

  telemetry: {
    exists: boolean;
    eventCount: number | null;
  };

  survey: {
    exists: boolean;
    nextGoal: string | null;
    updatedAtMs: number | null;
  };
};

const fetchProfile = async (uid: string) => {
  const { db } = getAdmin();
  const c = monitorConfig.users;

  const ref = db
    .collection(c.collection)
    .doc(uid)
    .collection(c.experimentSubcollection)
    .doc(c.experimentInfoDocId);

  const snap = await ref.get();

  if (!snap.exists) {
    return {
      name: null,
      age: null,
      gender: null,
    };
  }

  const data = snap.data() as Record<string, unknown>;
  const f = c.profileFields;

  return {
    name: (data[f.name] as string | undefined) ?? null,
    age: (data[f.age] as number | undefined) ?? null,
    gender: (data[f.gender] as string | undefined) ?? null,
  };
};

const fetchSurvey = async (uid: string, dateKey: string) => {
  const { db } = getAdmin();
  const s = monitorConfig.survey;

  const ref = db
    .collection("users")
    .doc(uid)
    .collection(s.subcollection)
    .doc(dateKey);

  const snap = await ref.get();

  if (!snap.exists) {
    return { exists: false, nextGoal: null, updatedAtMs: null };
  }

  const data = snap.data() as Record<string, unknown>;

  return {
    exists: true,
    nextGoal: (data[s.fields.nextGoal] as string | undefined) ?? null,
    updatedAtMs: (data[s.fields.updatedAtMs] as number | undefined) ?? null,
  };
};

const fetchStorageCount = async (path: string) => {
  const { storage } = getAdmin();
  const bucket = storage.bucket();

  const file = bucket.file(path);
  const [exists] = await file.exists();
  if (!exists) return { exists: false, eventCount: null };

  const [buf] = await file.download();
  const cnt = await countGzipLines(buf);
  return { exists: true, eventCount: cnt };
};

export const buildDashboard = async (
  dateKey: string
): Promise<UserRow[]> => {
  const { db } = getAdmin();

  const userSnap = await db
    .collection(monitorConfig.users.collection)
    .get();

  const userIds = userSnap.docs.map((d) => d.id);

  const limit = pLimit(6);

  const tasks = userIds.map((userId) =>
    limit(async (): Promise<UserRow> => {
      const usagePath = monitorConfig.storagePaths.usage(
        userId,
        dateKey
      );
      const telemetryPath = monitorConfig.storagePaths.telemetry(
        userId,
        dateKey
      );

      const [profile, usage, telemetry, survey] = await Promise.all([
        fetchProfile(userId),
        fetchStorageCount(usagePath),
        fetchStorageCount(telemetryPath),
        fetchSurvey(userId, dateKey),
      ]);

      return {
        userId,
        profile,
        usage,
        telemetry,
        survey,
      };
    })
  );

  return Promise.all(tasks);
};