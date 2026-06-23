import { useMemo } from "react";
import { DAYS } from "../lib/api";

export interface GridSession {
  day: number; order: number; startTime: string; endTime: string; period?: string;
  subject: string; color: string; line2?: string; line3?: string;
}

export function TimetableGrid({ sessions }: { sessions: GridSession[] }) {
  const orders = useMemo(() => {
    const m = new Map<number, { order: number; startTime: string; endTime: string; period?: string }>();
    for (const s of sessions) if (!m.has(s.order)) m.set(s.order, { order: s.order, startTime: s.startTime, endTime: s.endTime, period: s.period });
    return Array.from(m.values()).sort((a, b) => a.order - b.order);
  }, [sessions]);

  const cellOf = (day: number, order: number) => sessions.find((s) => s.day === day && s.order === order);

  if (sessions.length === 0) return <div className="empty">Aucune séance à afficher.</div>;

  return (
    <div className="tt">
      <div className="tt-grid" style={{ gridTemplateColumns: `92px repeat(${DAYS.length}, 1fr)` }}>
        <div className="tt-corner" />
        {DAYS.map((d) => <div key={d} className="tt-dayhead">{d}</div>)}
        {orders.map((o, idx) => {
          const prev = orders[idx - 1];
          const lunch = prev && prev.period === "MATIN" && o.period === "APRESMIDI";
          return (
            <div key={o.order} style={{ display: "contents" }}>
              {lunch && <div className="tt-lunch">Pause déjeuner</div>}
              <div className="tt-time"><span>{o.startTime}</span><span className="sub">{o.endTime}</span></div>
              {DAYS.map((_, i) => {
                const s = cellOf(i + 1, o.order);
                if (!s) return <div key={i} className="tt-cell" />;
                return (
                  <div key={i} className="tt-cell">
                    <div className="tt-block" style={{ ["--bl" as any]: s.color, ["--bg" as any]: s.color + "22" }}>
                      <span className="s">{s.subject}</span>
                      {s.line2 && <span className="m">{s.line2}</span>}
                      {s.line3 && <span className="r">{s.line3}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
