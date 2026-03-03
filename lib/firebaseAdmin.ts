import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

export const getAdmin = () => {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY;

    console.log("[ADMIN ENV] FIREBASE_PROJECT_ID:", projectId);
    console.log("[ADMIN ENV] FIREBASE_CLIENT_EMAIL:", clientEmail);
    console.log("[ADMIN ENV] FIREBASE_STORAGE_BUCKET:", process.env.FIREBASE_STORAGE_BUCKET);
    console.log("[ADMIN ENV] FIRESTORE_EMULATOR_HOST:", process.env.FIRESTORE_EMULATOR_HOST ?? "(not set)");

    if (!projectId || !clientEmail || !privateKeyRaw) {
      throw new Error("Missing Firebase Admin env vars (.env.local 확인 필요)");
    }

    console.log("[ENV CHECK] PROJECT_ID =", JSON.stringify(process.env.FIREBASE_PROJECT_ID));
    console.log("[ENV CHECK] CLIENT_EMAIL =", JSON.stringify(process.env.FIREBASE_CLIENT_EMAIL));
    console.log("[ENV CHECK] BUCKET =", JSON.stringify(process.env.FIREBASE_STORAGE_BUCKET));
    console.log("[ENV CHECK] PRIVATE_KEY exists =", Boolean(process.env.FIREBASE_PRIVATE_KEY));

    const privateKey = privateKeyRaw.replace(/\\n/g, "\n");

    const app = initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    });

    console.log("[ADMIN APP] initialized projectId:", app.options.projectId);
  }

  const db = getFirestore();
  const storage = getStorage();
  return { db, storage };
};