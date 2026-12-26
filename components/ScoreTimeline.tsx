import { useState } from "react";
import { Card } from "./ui/card";
import {
  ReferenceDot,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import type { simulate } from "@/lib/engines/simulation";
import { Calendar } from "lucide-react";

interface ScoreTimelineProps {
  timeline: ReturnType<typeof simulate>;
  baseScore: number;
}

export function ScoreTimeline({ timeline, baseScore }: ScoreTimelineProps) {
  const [index, select] = useState(0);
  const [span, setSpan] = useState(24);
  const point = timeline[index];
  const first = Math.min(Math.floor(index / span) * span, 24 - span);
  const visible = timeline.slice(first, first + span);
  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="size-5 text-blue-600" />
            <h2>Illustrative timeline</h2>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-gray-400 rounded-full" />
              <span className="text-gray-600">Starting</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-600 rounded-full" />
              <span className="text-gray-600">{span} months</span>
            </div>
          </div>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={visible}
              margin={{ top: 5, right: 20, left: 0, bottom: 60 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="label"
                stroke="#9ca3af"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis
                domain={[300, 850]}
                stroke="#9ca3af"
                tick={{ fontSize: 12 }}
                ticks={[300, 450, 600, 750, 850]}
              />
              <Tooltip
                labelFormatter={(label) =>
                  [
                    label,
                    ...(visible.find((p) => p.label === label)?.events || []),
                  ].join(" · ")
                }
                wrapperStyle={{
                  maxWidth: 230,
                  whiteSpace: "normal",
                  overflowWrap: "anywhere",
                }}
              />
              {visible
                .filter((p) => p.events.length)
                .map((p) => (
                  <ReferenceDot
                    key={p.label}
                    x={p.label}
                    y={p.score}
                    r={7}
                    fill="#d97706"
                    stroke="white"
                  />
                ))}

              {/* Reference line for base score */}
              <ReferenceLine
                y={baseScore}
                stroke="#9ca3af"
                strokeDasharray="5 5"
                label={{
                  value: "Start",
                  position: "insideTopLeft",
                  fill: "#6b7280",
                  fontSize: 12,
                }}
              />

              {/* Score range reference lines */}
              <ReferenceLine
                y={580}
                stroke="#fca5a5"
                strokeDasharray="2 2"
                strokeOpacity={0.3}
              />
              <ReferenceLine
                y={670}
                stroke="#fde047"
                strokeDasharray="2 2"
                strokeOpacity={0.3}
              />
              <ReferenceLine
                y={740}
                stroke="#bef264"
                strokeDasharray="2 2"
                strokeOpacity={0.3}
              />
              <ReferenceLine
                y={800}
                stroke="#86efac"
                strokeDasharray="2 2"
                strokeOpacity={0.3}
              />

              <Line
                type="monotone"
                dataKey="score"
                stroke="#087970"
                strokeWidth={3}
                dot={{ fill: "#087970", r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {[6, 12, 24].map((n) => (
            <button
              className="rounded border px-3 py-1 aria-pressed:bg-teal-100"
              key={n}
              aria-pressed={span === n}
              onClick={() => setSpan(n)}
            >
              {n} mo
            </button>
          ))}
          <span className="text-xs text-amber-800">
            Orange markers show actions
          </span>
        </div>
        <input
          aria-label="Timeline month"
          className="w-full accent-teal-700"
          type="range"
          min="0"
          max="23"
          value={index}
          onChange={(e) => select(e.target.valueAsNumber)}
        />
        <div
          aria-live="polite"
          className="rounded-lg bg-teal-50 p-4 break-words"
        >
          <b>
            {point.label} · {point.score} points
          </b>
          <p>{point.events.join(" · ") || "No scheduled action"}</p>
        </div>
      </div>
    </Card>
  );
}
