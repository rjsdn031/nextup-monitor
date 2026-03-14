import { NextResponse } from "next/server";
import { todayDateKey } from "@/lib/dateKey";
import { buildDashboard } from "@/lib/monitor";
import { getAdmin } from "@/lib/firebaseAdmin";

export async function GET(req: Request) {
  const { db } = getAdmin();

  const url = new URL(req.url);
  const dateKey = url.searchParams.get("dateKey") ?? todayDateKey();

  const rows = await buildDashboard(dateKey);
  return NextResponse.json({ dateKey, rows });
}