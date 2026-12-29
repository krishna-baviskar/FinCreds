import { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  Plus,
  CreditCard,
  IndianRupee,
  Landmark,
  Search,
  Calendar,
  TrendingUp,
  Sparkles,
  Loader2,
} from "lucide-react";
import { category, type Scenario } from "@/lib/validation/simulation";
import { explanation } from "@/lib/validation/education";
import { addMonths, parseISO, format } from "date-fns";

interface ScenarioBuilderProps {
  onAddScenario: (scenario: Omit<Scenario, "id">) => void;

  start: string;
  demo: boolean;
}

export const scenarioTemplates = {
  payment: [
    {
      action: "Pay off credit card balance",
      impact: 35,
      timeframe: 2,
      description:
        "Compare the drop in revolving balances with your available limits.",
    },
    {
      action: "Make on-time payments for 6 months",
      impact: 40,
      timeframe: 6,
      description: "Check the due date in each payment cycle.",
    },
    {
      action: "Miss a payment",
      impact: -80,
      timeframe: 1,
      description: "Review missed due dates and any overdue balance.",
    },
    {
      action: "Pay minimum only",
      impact: -5,
      timeframe: 3,
      description: "A minimum payment can leave a balance outstanding.",
    },
  ],
  credit_card: [
    {
      action: "Open a new credit card",
      impact: -15,
      timeframe: 2,
      description: "Compare the application with the added available credit.",
    },
    {
      action: "Close oldest credit card",
      impact: -25,
      timeframe: 1,
      description: "Consider how much available credit remains after closure.",
    },
    {
      action: "Become authorized user on old account",
      impact: 30,
      timeframe: 3,
      description: "Check whether the account is included in your records.",
    },
    {
      action: "Max out credit card",
      impact: -45,
      timeframe: 1,
      description: "Explore a balance close to the card limit.",
    },
  ],
  loan: [
    {
      action: "Apply for auto loan",
      impact: -10,
      timeframe: 2,
      description: "Review the new application and future instalments.",
    },
    {
      action: "Pay off auto loan",
      impact: 20,
      timeframe: 3,
      description:
        "Compare the final instalment with the ongoing loan schedule.",
    },
    {
      action: "Apply for mortgage",
      impact: -15,
      timeframe: 3,
      description: "Review the application and long repayment commitment.",
    },
    {
      action: "Consolidate debt",
      impact: 25,
      timeframe: 4,
      description:
        "Compare the combined payment schedule with the original debts.",
    },
  ],
  inquiry: [
    {
      action: "Apply for 1 new credit account",
      impact: -5,
      timeframe: 1,
      description: "Review the reason for the new enquiry.",
    },
    {
      action: "Apply for multiple accounts (rate shopping)",
      impact: -8,
      timeframe: 2,
      description: "Compare lender enquiries during the same window.",
    },
    {
      action: "Apply for 3+ unrelated accounts",
      impact: -30,
      timeframe: 3,
      description: "Inspect multiple unrelated applications together.",
    },
    {
      action: "Wait 12 months",
      impact: 10,
      timeframe: 12,
      description: "Compare an interval with no new applications.",
    },
  ],
  credit_limit: [
    {
      action: "Request credit limit increase",
      impact: 25,
      timeframe: 2,
      description: "Check whether balances stay constant after a higher limit.",
    },
    {
      action: "Get automatic limit increase",
      impact: 20,
      timeframe: 1,
      description: "Compare available credit before and after the change.",
    },
    {
      action: "Reduce credit limit",
      impact: -20,
      timeframe: 1,
      description:
        "A smaller limit changes the share used at the same balance.",
    },
    {
      action: "Keep utilization under 30%",
      impact: 30,
      timeframe: 4,
      description: "Track how balance changes affect the share of credit used.",
    },
  ],
  account_age: [
    {
      action: "Wait 12 months (age accounts)",
      impact: 15,
      timeframe: 12,
      description: "Explore the passage of time without adding accounts.",
    },
    {
      action: "Keep old accounts open",
      impact: 10,
      timeframe: 6,
      description: "Review costs and activity on older accounts.",
    },
    {
      action: "Close recent account",
      impact: 5,
      timeframe: 1,
      description: "Review the remaining limits and account history.",
    },
    {
      action: "Close multiple old accounts",
      impact: -35,
      timeframe: 2,
      description: "Compare the combined effect on available limits.",
    },
  ],
};

const scenarioIcons = {
  payment: IndianRupee,
  credit_card: CreditCard,
  loan: Landmark,
  inquiry: Search,
  credit_limit: TrendingUp,
  account_age: Calendar,
};

export function ScenarioBuilder({
  onAddScenario,

  start,
  demo,
}: ScenarioBuilderProps) {
  const [selectedType, setSelectedType] = useState<string>("");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [customScenario, setCustomScenario] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");

  const monthYearOptions = Array.from({ length: 24 }, (_, i) =>
    format(addMonths(parseISO(start), i), "yyyy-MM"),
  );
  const [points, setPoints] = useState("0"),
    [months, setMonths] = useState("1");
  const [monthly, setMonthly] = useState(false);
  const handleAddScenario = () => {
    if (!selectedType || !selectedTemplate) return;

    const type = category.parse(selectedType);
    const templates = scenarioTemplates[type];
    const template = templates[parseInt(selectedTemplate)];

    onAddScenario({
      type,
      action: template.action,
      impact: template.impact,
      timeframe: template.timeframe,
      description: template.description,
      frequency: monthly ? "monthly" : "once",
      month: selectedMonth || start,
    });

    setSelectedTemplate("");
    setSelectedMonth("");
  };

  const handleAnalyzeCustomScenario = async () => {
    if (!customScenario.trim()) return;

    setAnalyzing(true);
    setError("");

    try {
      // Determine scenario type based on description (simple heuristic)
      let type: Scenario["type"] = "payment";
      const lowerDesc = customScenario.toLowerCase();
      if (lowerDesc.includes("card") || lowerDesc.includes("credit card"))
        type = "credit_card";
      else if (lowerDesc.includes("loan") || lowerDesc.includes("mortgage"))
        type = "loan";
      else if (lowerDesc.includes("inquiry") || lowerDesc.includes("apply"))
        type = "inquiry";
      else if (lowerDesc.includes("limit") || lowerDesc.includes("utilization"))
        type = "credit_limit";
      else if (
        lowerDesc.includes("age") ||
        lowerDesc.includes("old") ||
        lowerDesc.includes("close")
      )
        type = "account_age";

      const response = await fetch("/api/analyze-scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      if (!response.ok) throw Error();
      const note = explanation.parse((await response.json()).data.text);
      onAddScenario({
        type,
        action:
          customScenario.substring(0, 50) +
          (customScenario.length > 50 ? "..." : ""),
        impact: Number(points),
        timeframe: Number(months),
        description: note.slice(0, 500),
        frequency: monthly ? "monthly" : "once",
        month: selectedMonth || start, // Include selected month
      });

      setCustomScenario("");
      setSelectedMonth(""); // Reset month selection
    } catch {
      setError("AI unavailable or invalid response. Try Quick Select.");
    } finally {
      setAnalyzing(false);
    }
  };

  const getTypeLabel = (type: string) => {
    return type
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Plus className="size-5 text-teal-600" />
          <h2>Add Financial Scenario</h2>
        </div>

        <a
          href="/demo#financial-workspace"
          className="text-sm text-teal-800 underline"
          onClick={(e) => {
            const toggle = document.getElementById("open-financial-workspace");
            if (!toggle) return;
            e.preventDefault();
            if (toggle.getAttribute("aria-expanded") === "false")
              toggle.click();
            toggle.focus();
            document.getElementById("financial-workspace")?.scrollIntoView();
          }}
        >
          Build account-level financial actions
        </a>
        <label className="flex gap-2">
          <input
            type="checkbox"
            checked={monthly}
            onChange={(e) => setMonthly(e.target.checked)}
          />{" "}
          Repeat monthly over the duration (points shown are the total)
        </label>
        <Tabs defaultValue="quick" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="quick">Quick Select</TabsTrigger>
            <TabsTrigger value="custom" disabled={demo}>
              <Sparkles className="mr-2 h-4 w-4" />
              AI Custom
            </TabsTrigger>
          </TabsList>

          <TabsContent value="quick" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 [&>div]:min-w-0">
              {/* Scenario Type Selection */}
              <div className="space-y-2">
                <Label>Scenario Category</Label>
                <Select
                  value={selectedType}
                  onValueChange={(value) => {
                    setSelectedType(value);
                    setSelectedTemplate("");
                  }}
                >
                  <SelectTrigger aria-label="Scenario category">
                    <SelectValue placeholder="Select category..." />
                  </SelectTrigger>
                  <SelectContent>
                    {category.options.map((type) => {
                      const Icon = scenarioIcons[type];
                      return (
                        <SelectItem key={type} value={type}>
                          <div className="flex items-center gap-2">
                            <Icon className="size-4" />
                            <span>{getTypeLabel(type)}</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {/* Action Selection */}
              <div className="space-y-2">
                <Label>Financial Action</Label>
                <Select
                  value={selectedTemplate}
                  onValueChange={setSelectedTemplate}
                  disabled={!selectedType}
                >
                  <SelectTrigger aria-label="Financial action">
                    <SelectValue placeholder="Select action..." />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedType &&
                      scenarioTemplates[category.parse(selectedType)].map(
                        (template, index) => (
                          <SelectItem key={index} value={index.toString()}>
                            <div className="flex items-center justify-between gap-4">
                              <span>{template.action}</span>
                              <span
                                className={`text-xs ${template.impact > 0 ? "text-green-600" : "text-red-600"}`}
                              >
                                {template.impact > 0 ? "+" : ""}
                                {template.impact}
                              </span>
                            </div>
                          </SelectItem>
                        ),
                      )}
                  </SelectContent>
                </Select>
              </div>

              {/* Month & Year Selection */}
              <div className="space-y-2">
                <Label>Target Month & Year</Label>
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger aria-label="Target month">
                    <SelectValue placeholder="Select month & year..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {monthYearOptions.map((monthYear) => (
                      <SelectItem key={monthYear} value={monthYear}>
                        {monthYear}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Preview */}
            {selectedType && selectedTemplate && (
              <div className="p-4 bg-teal-50 border border-teal-200 rounded-lg space-y-2">
                <p className="text-sm">
                  {
                    scenarioTemplates[category.parse(selectedType)][
                      parseInt(selectedTemplate)
                    ].description
                  }
                </p>
                <div className="flex items-center gap-4 text-sm flex-wrap">
                  <span className="text-gray-600">
                    Impact:{" "}
                    <span
                      className={
                        scenarioTemplates[category.parse(selectedType)][
                          parseInt(selectedTemplate)
                        ].impact > 0
                          ? "text-green-600"
                          : "text-red-600"
                      }
                    >
                      {scenarioTemplates[category.parse(selectedType)][
                        parseInt(selectedTemplate)
                      ].impact > 0
                        ? "+"
                        : ""}
                      {
                        scenarioTemplates[category.parse(selectedType)][
                          parseInt(selectedTemplate)
                        ].impact
                      }{" "}
                      points
                    </span>
                  </span>
                  <span className="text-gray-600">
                    Timeframe:{" "}
                    {
                      scenarioTemplates[category.parse(selectedType)][
                        parseInt(selectedTemplate)
                      ].timeframe
                    }{" "}
                    months
                  </span>
                  {selectedMonth && (
                    <span className="text-gray-600">
                      Target Month:{" "}
                      <span className="font-medium text-teal-600">
                        {selectedMonth}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            )}

            <Button
              onClick={handleAddScenario}
              disabled={!selectedType || !selectedTemplate || !selectedMonth}
              className="w-full"
            >
              <Plus className="size-4 mr-2" />
              Add Scenario
            </Button>
          </TabsContent>

          <TabsContent value="custom" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Describe Your Financial Scenario</Label>
              <Textarea
                maxLength={800}
                placeholder="Example: I want to apply for a new credit card with a higher limit..."
                value={customScenario}
                onChange={(e) => setCustomScenario(e.target.value)}
                rows={4}
                disabled={analyzing}
              />
              <p className="text-xs text-gray-500">
                Use synthetic examples. Only the inferred category goes to
                Google Gemini. You supply the assumptions.
              </p>
            </div>

            <label className="block">
              Total points{" "}
              <input
                className="border"
                type="number"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
              />
            </label>
            <label className="block">
              Months{" "}
              <input
                className="border"
                type="number"
                value={months}
                onChange={(e) => setMonths(e.target.value)}
              />
            </label>
            <div className="space-y-2">
              <Label>Target Month & Year (Optional)</Label>
              <Select
                value={selectedMonth}
                onValueChange={setSelectedMonth}
                disabled={analyzing}
              >
                <SelectTrigger aria-label="Custom target month">
                  <SelectValue placeholder="Select month & year (optional)..." />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {monthYearOptions.map((monthYear) => (
                    <SelectItem key={monthYear} value={monthYear}>
                      {monthYear}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                When should this scenario take effect? Leave blank to use the
                first month of this simulation.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                {error}
              </div>
            )}

            <Button
              onClick={handleAnalyzeCustomScenario}
              disabled={
                !customScenario.trim() ||
                analyzing ||
                !points ||
                !Number.isInteger(Number(points)) ||
                Math.abs(Number(points)) > 150 ||
                !Number.isInteger(Number(months)) ||
                Number(months) < 1 ||
                Number(months) > 24
              }
              className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700"
            >
              {analyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Analyze with AI
                </>
              )}
            </Button>
          </TabsContent>
        </Tabs>
      </div>
    </Card>
  );
}
