"use client";

import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";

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
  telemetry: {
    totalEvents: number;
    alarmTriggered: boolean;
    alarmTriggeredAtMs: number | null;
    overlayShown: boolean;
    overlaySessions: OverlaySessionSummary[];
  };
  usage: {
    totalEvents: number;
    totalPackages: number;
    topPackages: Array<{
      packageName: string;
      count: number;
    }>;
  };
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

const formatDateTime = (ms: number | null) => {
  if (!ms) return "-";

  return new Date(ms).toLocaleString("ko-KR", {
    hour12: false,
  });
};

const boolBadgeStyle = (value: boolean): React.CSSProperties => ({
  display: "inline-block",
  padding: "4px 8px",
  borderRadius: 999,
  fontSize: 12,
  fontWeight: 700,
  backgroundColor: value ? "#e8f5e9" : "#ffebee",
  color: value ? "#2e7d32" : "#c62828",
});

const cardStyle: React.CSSProperties = {
  border: "1px solid #e5e7eb",
  borderRadius: 12,
  padding: 16,
  background: "#fff",
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 700,
  marginBottom: 12,
};

export default function UserDetailPage({
  params,
}: {
  params: Promise<{ uid: string }>;
}) {
  const { uid } = use(params);

  const [dateKey, setDateKey] = useState("");
  const [data, setData] = useState<UserDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const overlayCount = useMemo(() => {
    return data?.telemetry.overlaySessions.length ?? 0;
  }, [data]);

  const fetchDetail = async (targetDateKey?: string) => {
    setLoading(true);
    setError(null);

    try {
      const qs = targetDateKey
        ? `?dateKey=${encodeURIComponent(targetDateKey)}`
        : "";
      const res = await fetch(`/api/users/${uid}${qs}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }

      const json = (await res.json()) as UserDetailResponse;
      setData(json);
      setDateKey(json.dateKey);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [uid]);

  const canQuery = isValidDateKey(dateKey) && !loading;

  return (
    <main
      style={{
        padding: 16,
        fontFamily: "system-ui",
        background: "#f8fafc",
        minHeight: "100vh",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>
            {data?.profile.name ?? "(이름 없음)"}
          </div>
          <div style={{ fontSize: 13, color: "#6b7280", marginTop: 4 }}>
            {uid}
          </div>
        </div>

        <Link
          href="/"
          style={{
            textDecoration: "none",
            color: "#111827",
            border: "1px solid #d1d5db",
            borderRadius: 8,
            padding: "8px 12px",
            background: "#fff",
          }}
        >
          대시보드로
        </Link>
      </div>

      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        <button
          onClick={() => {
            if (!isValidDateKey(dateKey)) return;
            const next = addDaysToDateKey(dateKey, -1);
            fetchDetail(next);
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
                fetchDetail(dateKey);
              }
            }}
            style={{ marginLeft: 8 }}
            placeholder="YYYY-MM-DD"
          />
        </label>

        <button onClick={() => fetchDetail(dateKey)} disabled={!canQuery}>
          {loading ? "Loading..." : "조회"}
        </button>

        <button
          onClick={() => {
            if (!isValidDateKey(dateKey)) return;
            const next = addDaysToDateKey(dateKey, +1);
            fetchDetail(next);
          }}
          disabled={loading || !isValidDateKey(dateKey)}
        >
          +1일
        </button>

        {!isValidDateKey(dateKey) && dateKey.length > 0 && (
          <span style={{ fontSize: 12, color: "#b45309" }}>
            형식: YYYY-MM-DD
          </span>
        )}
      </div>

      {error && (
        <div
          style={{
            ...cardStyle,
            borderColor: "#fecaca",
            background: "#fff1f2",
            color: "#991b1b",
            marginBottom: 16,
            whiteSpace: "pre-wrap",
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 16,
          marginBottom: 16,
        }}
      >
        <section style={cardStyle}>
          <div style={sectionTitleStyle}>프로필</div>
          <InfoRow label="이름" value={data?.profile.name ?? "-"} />
          <InfoRow label="나이" value={data?.profile.age?.toString() ?? "-"} />
          <InfoRow label="성별" value={data?.profile.gender ?? "-"} />
          <InfoRow
            label="정보 수정 시각"
            value={formatDateTime(data?.profile.updatedAtMs ?? null)}
          />
        </section>

        <section style={cardStyle}>
          <div style={sectionTitleStyle}>현재 알람</div>
          <InfoRow label="시간" value={data?.currentAlarm?.time ?? "-"} />
          <InfoRow
            label="알람 이름"
            value={data?.currentAlarm?.alarmName ?? "-"}
          />
          <InfoRow
            label="스누즈 사용"
            value={
              data?.currentAlarm?.snoozeEnabled == null
                ? "-"
                : data.currentAlarm.snoozeEnabled
                ? "예"
                : "아니오"
            }
          />
          <InfoRow
            label="스누즈 간격"
            value={data?.currentAlarm?.snoozeInterval?.toString() ?? "-"}
          />
          <InfoRow
            label="스냅샷 수정 시각"
            value={formatDateTime(data?.currentAlarm?.updatedAtMs ?? null)}
          />
        </section>
      </div>

      <section style={{ ...cardStyle, marginBottom: 16 }}>
        <div style={sectionTitleStyle}>오늘 상태 요약</div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <SummaryBox
            label="알람 울림"
            value={data?.telemetry.alarmTriggered ?? false}
          />
          <SummaryBox
            label="오버레이 노출"
            value={data?.telemetry.overlayShown ?? false}
          />
          <SummaryBox
            label="설문 제출"
            value={data?.survey.exists ?? false}
          />
          <div
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 10,
              padding: 12,
              background: "#fff",
            }}
          >
            <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 6 }}>
              알람 울린 시각
            </div>
            <div style={{ fontWeight: 700 }}>
              {formatDateTime(data?.telemetry.alarmTriggeredAtMs ?? null)}
            </div>
          </div>
        </div>

        <div>
          <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 6 }}>
            목표 문장
          </div>
          <div
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 10,
              padding: 12,
              background: data?.survey.nextGoal ? "#fff" : "#fff1f2",
              color: data?.survey.nextGoal ? "#111827" : "#991b1b",
              fontWeight: 600,
            }}
          >
            {data?.survey.nextGoal ?? "-"}
          </div>
        </div>
      </section>

      <section style={{ ...cardStyle, marginBottom: 16 }}>
        <div style={sectionTitleStyle}>
          오버레이 세션 ({overlayCount})
        </div>

        {overlayCount === 0 ? (
          <div style={{ color: "#6b7280" }}>해당 날짜의 오버레이 세션이 없습니다.</div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {data?.telemetry.overlaySessions.map((session) => (
              <div
                key={session.overlaySessionId}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 10,
                  padding: 12,
                  background: "#fff",
                }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    marginBottom: 8,
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <span>{session.target ?? "(target 없음)"}</span>
                  <span style={{ fontSize: 12, color: "#6b7280" }}>
                    {formatDateTime(session.shownAtMs)}
                  </span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <MiniInfo label="직전 앱" value={session.appOpenedBeforeOverlay ?? "-"} />
                  <MiniBool label="마이크 시도" value={session.micTried} />
                  <MiniBool label="음성 성공" value={session.speechSucceeded} />
                  <MiniBool label="음성 실패" value={session.speechFailed} />
                  <MiniBool label="앱 사용 클릭" value={session.appUseClicked} />
                </div>

                <div style={{ fontSize: 12, color: "#6b7280" }}>
                  sessionId: {session.overlaySessionId}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={cardStyle}>
        <div style={sectionTitleStyle}>사용량 요약</div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <StatCard label="총 usage 이벤트" value={data?.usage.totalEvents ?? 0} />
          <StatCard label="앱 개수" value={data?.usage.totalPackages ?? 0} />
          <StatCard label="총 telemetry 이벤트" value={data?.telemetry.totalEvents ?? 0} />
        </div>

        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>
          상위 앱
        </div>

        {data?.usage.topPackages.length ? (
          <table
            cellPadding={8}
            style={{
              width: "100%",
              borderCollapse: "collapse",
            }}
          >
            <thead>
              <tr>
                <th align="left">Package</th>
                <th align="left">Count</th>
              </tr>
            </thead>
            <tbody>
              {data.usage.topPackages.map((item) => (
                <tr key={item.packageName} style={{ borderTop: "1px solid #e5e7eb" }}>
                  <td>{item.packageName}</td>
                  <td>{item.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ color: "#6b7280" }}>usage 데이터가 없습니다.</div>
        )}
      </section>
    </main>
  );
}

const InfoRow = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "120px 1fr",
        gap: 8,
        padding: "6px 0",
      }}
    >
      <div style={{ color: "#6b7280", fontSize: 13 }}>{label}</div>
      <div style={{ fontWeight: 600 }}>{value}</div>
    </div>
  );
};

const SummaryBox = ({
  label,
  value,
}: {
  label: string;
  value: boolean;
}) => {
  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 10,
        padding: 12,
        background: "#fff",
      }}
    >
      <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 6 }}>
        {label}
      </div>
      <span style={boolBadgeStyle(value)}>{value ? "YES" : "NO"}</span>
    </div>
  );
};

const StatCard = ({
  label,
  value,
}: {
  label: string;
  value: number;
}) => {
  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 10,
        padding: 12,
        background: "#fff",
      }}
    >
      <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 800 }}>{value}</div>
    </div>
  );
};

const MiniInfo = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => {
  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 8,
        padding: 10,
        background: "#f9fafb",
      }}
    >
      <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 4 }}>
        {label}
      </div>
      <div style={{ fontSize: 13, fontWeight: 600, wordBreak: "break-all" }}>
        {value}
      </div>
    </div>
  );
};

const MiniBool = ({
  label,
  value,
}: {
  label: string;
  value: boolean;
}) => {
  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 8,
        padding: 10,
        background: "#f9fafb",
      }}
    >
      <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 4 }}>
        {label}
      </div>
      <span style={boolBadgeStyle(value)}>{value ? "YES" : "NO"}</span>
    </div>
  );
};