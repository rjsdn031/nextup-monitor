"use client";

import Link from "next/dist/client/link";
import { useEffect, useMemo, useState } from "react";

type Row = {
  userId: string;
  profile: {
    name: string | null;
    age: number | null;
    gender: string | null;
  };
  usage: { exists: boolean; eventCount: number | null };
  telemetry: { exists: boolean; eventCount: number | null };
  survey: { exists: boolean; nextGoal: string | null };
};

const isValidDateKey = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

const addDaysToDateKey = (dateKey: string, deltaDays: number) => {
  if (!isValidDateKey(dateKey)) return dateKey;

  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);

  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export default function Page() {
  const [dateKey, setDateKey] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redCount = useMemo(() => {
    return rows.filter((r) => !r.usage.exists || !r.telemetry.exists).length;
  }, [rows]);

  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => {
      const an = (a.profile?.name ?? "").trim();
      const bn = (b.profile?.name ?? "").trim();
      const nameCmp = an.localeCompare(bn, "ko");
      if (nameCmp !== 0) return nameCmp;

      return a.userId.localeCompare(b.userId);
    });
  }, [rows]);

  const fetchDashboard = async (dk: string) => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/dashboard?dateKey=${encodeURIComponent(dk)}`,
        { cache: "no-store" }
      );

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }

      const json = await res.json();
      setRows(json.rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  // 초기 1회: 서버가 내려준 기본 dateKey로 셋업
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || `HTTP ${res.status}`);
        }

        const json = await res.json();
        setDateKey(json.dateKey);
        setRows(json.rows);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  const canQuery = isValidDateKey(dateKey) && !loading;

  const statusStyle = (
    ok: boolean,
    count: number | null
  ): React.CSSProperties => {
    if (!ok) {
      return {
        backgroundColor: "#ffebee",
        color: "#c62828",
        fontWeight: 600,
      };
    }

    if (count === 0) {
      return {
        backgroundColor: "#fff8e1",
        color: "#f57f17",
        fontWeight: 600,
      };
    }

    return {
      backgroundColor: "#e8f5e9",
      color: "#2e7d32",
      fontWeight: 600,
    };
  };

  const nextGoalStyle = (goal: string | null): React.CSSProperties => {
    if (!goal || goal === "-") {
      return {
        backgroundColor: "#ffebee",
        color: "#c62828",
        fontWeight: 600,
      };
    }

    const trimmed = goal.trim();

    if (trimmed.length <= 2) {
      return {
        backgroundColor: "#fff8e1",
        color: "#f57f17",
        fontWeight: 600,
      };
    }

    return {
      backgroundColor: "#e8f5e9",
      color: "#2e7d32",
      fontWeight: 600,
    };
  };

  return (
    <main style={{ padding: 16, fontFamily: "system-ui" }}>
      <h1>NextUp Data Monitor</h1>

      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          marginBottom: 12,
          flexWrap: "wrap",
        }}
      >
        <button
          onClick={() => {
            if (!isValidDateKey(dateKey)) return;
            const next = addDaysToDateKey(dateKey, -1);
            setDateKey(next);
            fetchDashboard(next);
          }}
          disabled={loading || !isValidDateKey(dateKey)}
        >
          -1일
        </button>

        <label>
          dateKey:
          <input
            value={dateKey}
            onChange={(e) => setDateKey(e.target.value.trim())}
            onKeyDown={(e) => {
              if (e.key === "Enter" && isValidDateKey(dateKey)) {
                fetchDashboard(dateKey);
              }
            }}
            style={{ marginLeft: 8 }}
            placeholder="YYYY-MM-DD"
            inputMode="numeric"
          />
        </label>

        <button
          onClick={() => fetchDashboard(dateKey)}
          disabled={!canQuery}
        >
          {loading ? "Loading..." : "조회"}
        </button>

        <button
          onClick={() => {
            if (!isValidDateKey(dateKey)) return;
            const next = addDaysToDateKey(dateKey, +1);
            setDateKey(next);
            fetchDashboard(next);
          }}
          disabled={loading || !isValidDateKey(dateKey)}
        >
          +1일
        </button>

        {!isValidDateKey(dateKey) && dateKey.length > 0 && (
          <span style={{ fontSize: 12, opacity: 0.8 }}>
            형식: YYYY-MM-DD
          </span>
        )}

        <span style={{ marginLeft: 8 }}>
          Missing usage/telemetry users: {redCount}/{rows.length}
        </span>
      </div>

      {error && (
        <div
          style={{
            padding: 12,
            border: "1px solid #ffd0d0",
            background: "#fff4f4",
            marginBottom: 12,
            whiteSpace: "pre-wrap",
          }}
        >
          {error}
        </div>
      )}

      <table
        cellPadding={8}
        style={{ borderCollapse: "collapse", width: "100%" }}
      >
        <thead>
          <tr>
            <th align="left">User</th>
            <th align="left">Usage</th>
            <th align="left">Telemetry</th>
            <th align="left">Survey</th>
            <th align="left">NextGoal</th>
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((r) => (
            <tr key={r.userId} style={{ borderTop: "1px solid #eee" }}>
              <td>
                <Link
                  href={`/users/${r.userId}?dateKey=${encodeURIComponent(dateKey)}`}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontWeight: 600 }}>
                      {r.profile?.name ?? "(이름 없음)"}
                    </span>
                    <span style={{ fontSize: 12, opacity: 0.6 }}>
                      {r.userId}
                    </span>
                  </div>
                </Link>
              </td>
              <td style={statusStyle(r.usage.exists, r.usage.eventCount)}>
                {r.usage.exists
                  ? `OK (${r.usage.eventCount ?? "?"})`
                  : "MISSING"}
              </td>
              <td style={statusStyle(r.telemetry.exists, r.telemetry.eventCount)}>
                {r.telemetry.exists
                  ? `OK (${r.telemetry.eventCount ?? "?"})`
                  : "MISSING"}
              </td>
              <td
                style={
                  r.survey.exists
                    ? { backgroundColor: "#e8f5e9", color: "#2e7d32", fontWeight: 600 }
                    : { backgroundColor: "#ffebee", color: "#c62828", fontWeight: 600 }
                }
              >
                {r.survey.exists ? "OK" : "MISSING"}
              </td>
              <td
                style={{
                  maxWidth: 520,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  ...nextGoalStyle(r.survey.nextGoal),
                }}
                title={r.survey.nextGoal ?? ""}
              >
                {r.survey.nextGoal ?? "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}