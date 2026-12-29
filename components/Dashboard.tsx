"use client";

import { useState, useEffect } from "react";
import { CreditScoreDisplay } from "../components/CreditScoreDisplay";
import { ScenarioBuilder } from "../components/ScenarioBuilder";
import { ScoreTimeline } from "../components/ScoreTimeline";
import { ScenarioCard } from "../components/ScenarioCard";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import { Save, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { Assistant } from "./Assistant";
import { Brand } from "./Brand";
import { browser } from "@/lib/supabase/browser";
import { GlassDashboard } from "./GlassDashboard";
import { ScenarioSelector } from "./ScenarioSelector";
import { ScenarioEditor } from "./ScenarioEditor";
import { SimulationHistory, type Entry } from "./SimulationHistory";
import { AIAnalysisPanel } from "./AIAnalysisPanel";
import { AIRiskAnalysis } from "./AIRiskAnalysis";
import { AIActionPlan } from "./AIActionPlan";
import { AICreditCoach } from "./AICreditCoach";
import { save, remove } from "@/lib/supabase/actions";
import {
  simulation,
  score,
  type Simulation,
  type Scenario,
} from "@/lib/validation/simulation";
import { simulate } from "@/lib/engines/simulation";
import { indiaDate } from "@/lib/config";

const tools = [
  ["analysis", "generate-analysis"],
  ["risks", "generate-risk-analysis"],
  ["plan", "generate-action-plan"],
];
export default function Dashboard({
  children,
  hasReports,
  overview = null,
  engagement,
  accountId,
  email = "",
  today,
  initial,
  demo = false,
  unavailable = false,
}: {
  children?: React.ReactNode;
  hasReports?: boolean;
  overview?: import("./overview").Overview;
  engagement?: import("@/lib/engagement").Profile;
  accountId?: string;
  email?: string;
  today: string;
  initial: Entry[];
  demo?: boolean;
  unavailable?: boolean;
}) {
  useEffect(() => {
    if (demo) return;
    const { data } = browser().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") location.replace("/login");
    });
    return () => data.subscription.unsubscribe();
  }, [demo]);
  const empty: Simulation = { start: today, baseScore: 680, scenarios: [] };
  const [history, setHistory] = useState(initial);
  const [simulationId, setId] = useState<string | undefined>(initial[0]?.id);
  const [data, update] = useState(initial[0]?.snapshot || empty);
  const current = history.find((r) => r.id === simulationId);
  const synced =
    current &&
    JSON.stringify(simulation.parse(current.snapshot)) ===
      JSON.stringify(simulation.parse(data));
  const [saveMessage, notify] = useState(
    unavailable ? "Some history could not be loaded." : "",
  );
  const [saving, busy] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState<Scenario>();
  const [editingScore, setEditingScore] = useState(false);
  const [tempScore, setTempScore] = useState("");
  const { start, baseScore, scenarios } = data;
  const timeline = simulate(data);
  const currentScore = timeline[timeline.length - 1].score;
  const totalImpact = currentScore - baseScore;
  function change(next: Simulation) {
    const parsed = simulation.safeParse(next);
    if (!parsed.success) {
      notify(
        "Check for duplicate actions or dates beyond the 24-month timeline. Maximum 32 actions.",
      );
      return;
    }
    update(parsed.data);
    notify("");
  }
  function handleScoreUpdate() {
    const parsed = score.safeParse(Number(tempScore));
    if (!parsed.success) {
      notify("Enter a whole number from 300 to 850.");
      return;
    }
    change({ ...data, baseScore: parsed.data });
    setEditingScore(false);
  }
  function addScenario(s: Omit<Scenario, "id">) {
    change({
      ...data,
      scenarios: [...scenarios, { ...s, id: crypto.randomUUID() }],
    });
  }
  function removeScenario(id: string) {
    change({ ...data, scenarios: scenarios.filter((s) => s.id !== id) });
  }
  function clearAllScenarios() {
    change({ ...data, scenarios: [] });
  }
  function loadSimulation(id: string) {
    const row = history.find((r) => r.id === id);
    setId(row?.id);
    change(row?.snapshot || empty);
    setEditingScore(false);
    setSelectedScenario(undefined);
  }
  function startNewSimulation() {
    loadSimulation("");
  }
  async function saveSimulation() {
    busy(true);
    try {
      const row = demo
        ? {
            id: simulationId || crypto.randomUUID(),
            snapshot: data,
            updated_at: new Date().toISOString(),
          }
        : await save(data, simulationId);
      if (!row) throw Error();
      setHistory([row, ...history.filter((r) => r.id !== row.id)]);
      setId(row.id);
      notify("Simulation saved.");
    } catch {
      notify("Save failed. Check your session and database setup.");
    } finally {
      busy(false);
    }
  }
  async function discard(id: string) {
    if (!id || !confirm("Delete this simulation?")) return;
    busy(true);
    try {
      if (!demo && !(await remove(id))) throw Error();
      setHistory(history.filter((r) => r.id !== id));
      if (id === simulationId) startNewSimulation();
    } catch {
      notify("Delete failed.");
    } finally {
      busy(false);
    }
  }

  return (
    <GlassDashboard
      engagement={engagement}
      overview={overview}
      base={baseScore}
      timeline={timeline}
      demo={demo}
      accountId={accountId}
      email={email}
      count={scenarios.length}
      saved={history.length}
      hasReports={!!hasReports}
      warning={saveMessage}
    >
      {children}
      <div id="model">
        <div
          inert={saving}
          className="container mx-auto px-4 pt-8 pb-24 max-w-7xl"
        >
          <div>
            <div className="flex flex-wrap justify-between gap-4 mb-6">
              <Brand />
              <div className="flex flex-wrap items-center gap-3">
                {!demo && (
                  <select
                    aria-label="History"
                    className="max-w-44"
                    value={simulationId || ""}
                    onChange={(e) => loadSimulation(e.target.value)}
                  >
                    <option value="">History</option>
                    {history.map((row) => (
                      <option key={row.id} value={row.id}>
                        {indiaDate(new Date(row.updated_at))}
                      </option>
                    ))}
                  </select>
                )}
                {(simulationId || scenarios.length > 0) && (
                  <Button
                    onClick={startNewSimulation}
                    variant="outline"
                    disabled={saving}
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    New
                  </Button>
                )}
                <Button
                  onClick={saveSimulation}
                  disabled={saving || (!simulationId && scenarios.length === 0)}
                  className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      {simulationId ? "Update" : "Save"}
                    </>
                  )}
                </Button>
                {!demo && (
                  <>
                    {simulationId && (
                      <button onClick={() => discard(simulationId)}>
                        Delete
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
            <p className="my-4 text-teal-900">
              {demo
                ? "Synthetic demo · Saves last until refresh. Live AI is off. "
                : ""}
              Educational model only. These hypothetical points do not predict
              any bureau score.
            </p>
            {saveMessage && (
              <Alert className="mb-4 bg-white border-teal-200">
                <AlertDescription className="text-green-800">
                  {saveMessage}
                </AlertDescription>
              </Alert>
            )}
            <div className="flex flex-wrap items-center gap-4">
              <p className="text-gray-600">Starting points · {start}</p>
              {editingScore ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    aria-label="Starting points"
                    type="number"
                    min="300"
                    max="850"
                    value={tempScore}
                    onChange={(e) => setTempScore(e.target.value)}
                    className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                    onKeyDown={(e) => e.key === "Enter" && handleScoreUpdate()}
                  />
                  <Button size="sm" onClick={handleScoreUpdate}>
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingScore(false);
                      setTempScore(baseScore.toString());
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setEditingScore(true);
                    setTempScore(baseScore.toString());
                  }}
                  className="font-semibold text-teal-600 hover:text-teal-700 underline"
                >
                  {baseScore}
                </button>
              )}
            </div>
          </div>

          <SimulationHistory
            rows={history}
            data={data}
            active={simulationId}
            load={loadSimulation}
            discard={discard}
          />
          <button
            className="guideStart mb-4"
            onClick={() =>
              document
                .getElementById("point-actions")
                ?.scrollIntoView({ block: "start" })
            }
          >
            Go to actions
          </button>
          {/* Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Main Score Display */}
            <div className="lg:col-span-1">
              <CreditScoreDisplay
                score={currentScore}
                baseScore={baseScore}
                totalImpact={totalImpact}
              />
            </div>

            {/* Timeline Chart */}
            <div className="lg:col-span-2 min-w-0">
              <ScoreTimeline timeline={timeline} baseScore={baseScore} />
            </div>
          </div>

          {/* Main Content Tabs */}
          <div id="point-actions" />
          <Tabs defaultValue="scenarios" className="space-y-6">
            <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-2 sm:grid-cols-4 h-auto">
              <TabsTrigger value="scenarios">Scenarios</TabsTrigger>
              <TabsTrigger value="analysis">Analysis</TabsTrigger>
              <TabsTrigger value="risks">Risks</TabsTrigger>
              <TabsTrigger value="plan">Action Plan</TabsTrigger>
            </TabsList>
            <TabsContent value="scenarios" className="space-y-6">
              <ScenarioSelector data={data} commit={change} />
              <ScenarioEditor data={data} commit={change} />
              <ScenarioBuilder
                key={simulationId || start}
                onAddScenario={addScenario}
                start={start}
                demo={demo}
              />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2>Active Scenarios ({scenarios.length})</h2>
                  {scenarios.length > 0 && (
                    <button
                      onClick={clearAllScenarios}
                      className="text-sm text-red-600 hover:text-red-700"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {scenarios.length === 0 ? (
                  <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                    <p className="text-gray-500">
                      No scenarios yet. Add your first financial action above to
                      see how it could impact this example.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {scenarios.map((scenario) => (
                      <div className="min-w-0" key={scenario.id}>
                        <ScenarioCard
                          scenario={scenario}
                          onRemove={removeScenario}
                          onSelect={setSelectedScenario}
                          isSelected={selectedScenario?.id === scenario.id}
                        />
                        <ScenarioEditor
                          key={JSON.stringify(scenario)}
                          original={scenario}
                          data={data}
                          commit={change}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
            {tools.map(([tab, path]) => (
              <TabsContent key={path} value={tab} className="space-y-4">
                <section className="p-5 bg-white rounded-xl break-words border">
                  {tab === "analysis" ? (
                    <AIAnalysisPanel data={data} />
                  ) : tab === "risks" ? (
                    <AIRiskAnalysis data={data} />
                  ) : (
                    <AIActionPlan data={data} />
                  )}
                </section>
                <Assistant
                  key={JSON.stringify([simulationId, data])}
                  path={path}
                  data={data}
                  id={synced ? simulationId : undefined}
                  cached={
                    synced
                      ? current?.fc_insights?.find((i) => i.kind === path)
                          ?.content
                      : undefined
                  }
                  onSaved={(content) =>
                    setHistory((prev) =>
                      prev.map((r) =>
                        r.id !== simulationId
                          ? r
                          : {
                              ...r,
                              fc_insights: [
                                ...(r.fc_insights || []).filter(
                                  (i) => i.kind !== path,
                                ),
                                { kind: path, content },
                              ],
                            },
                      ),
                    )
                  }
                  demo={demo}
                />
              </TabsContent>
            ))}{" "}
          </Tabs>
          <AICreditCoach key={JSON.stringify(data)} data={data} demo={demo} />
        </div>
      </div>
    </GlassDashboard>
  );
}
