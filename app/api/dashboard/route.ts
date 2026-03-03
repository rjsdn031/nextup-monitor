import { NextResponse } from "next/server";
import { todayDateKey } from "@/lib/dateKey";
import { buildDashboard } from "@/lib/monitor";
import { getAdmin } from "@/lib/firebaseAdmin";

export async function GET(req: Request) {
  const { db } = getAdmin();

  const probe = await db.collection("users").limit(1).get();
  console.log("[PROBE] users limit(1) size:", probe.size);
  if (!probe.empty) console.log("[PROBE] first uid:", probe.docs[0].id);

  const url = new URL(req.url);
  const dateKey = url.searchParams.get("dateKey") ?? todayDateKey();

  const rows = await buildDashboard(dateKey);
  return NextResponse.json({ dateKey, rows });
}