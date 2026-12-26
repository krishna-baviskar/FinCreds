import { Card } from "./ui/card";
import {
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
  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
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
              <span className="text-gray-600">24 months</span>
            </div>
          </div>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={timeline}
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
              <Tooltip />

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
      </div>
    </Card>
  );
}
