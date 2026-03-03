export const monitorConfig = {
  users: {
    collection: "users",
    experimentSubcollection: "experiment",
    experimentInfoDocId: "info",
    profileFields: {
      name: "name",
      age: "age",
      gender: "gender",
      updatedAtMs: "updatedAtMs",
    },
  },

  survey: {
    subcollection: "survey",
    fields: {
      nextGoal: "nextGoal",
      updatedAtMs: "updatedAtMs",
    },
  },

  storagePaths: {
    telemetry: (uid: string, dateKey: string) =>
      `users/${uid}/telemetry/dateKey=${dateKey}/telemetry.jsonl.gz`,

    usage: (uid: string, dateKey: string) =>
      `users/${uid}/usage/dateKey=${dateKey}/usage_${dateKey}.ndjson.gz`,
  },
} as const;