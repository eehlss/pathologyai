import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import {
  BarChart3,
  TrendingUp,
  Activity,
  Target,
  Gauge,
  Clock,
  Layers,
  FlaskConical,
  Microscope,
  Brain,
  CheckCircle2,
  UserCheck,
  Star,
  Edit2,
  XCircle,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";

interface AnalyticsData {
  activityByDay: Array<{ date: string; cases: number; slides: number; analyses: number }>;
  specimenDistribution: Array<{ type: string; count: number }>;
  stainDistribution: Array<{ type: string; count: number }>;
  analysisTypes: Array<{ type: string; count: number }>;
  caseStatusDistribution: Array<{ status: string; count: number }>;
  magnificationUsage: Array<{ magnification: string; count: number }>;
  diagnosticCategories: Array<{ category: string; count: number }>;
  processingTimes: Array<{ date: string; avgTime: number }>;
  modelUsage: Array<{ model: string; count: number }>;
  accuracyMetrics: { precision: number; recall: number; f1Score: number };
}

interface FeedbackStats {
  totalReviews: number;
  pendingReviews: number;
  approvedCount: number;
  rejectedCount: number;
  avgRating: number;
  correctionRate: number;
}

const CHART_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--accent))",
  "hsl(var(--muted-foreground))",
];

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ElementType;
  trend?: { value: number; positive: boolean };
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold font-mono">{value}</div>
        <p className="text-xs text-muted-foreground">
          {subtitle}
          {trend && (
            <span className={trend.positive ? "text-green-600 dark:text-green-400 ml-2" : "text-red-600 dark:text-red-400 ml-2"}>
              {trend.positive ? "+" : ""}{trend.value}%
            </span>
          )}
        </p>
      </CardContent>
    </Card>
  );
}

function ActivityChart({ data }: { data: AnalyticsData["activityByDay"] }) {
  const chartConfig: ChartConfig = {
    cases: { label: "Cases", color: "hsl(var(--primary))" },
    slides: { label: "Slides", color: "hsl(var(--chart-2))" },
    analyses: { label: "Analyses", color: "hsl(var(--chart-3))" },
  };

  const formattedData = data.slice(-14).map(d => ({
    ...d,
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));

  return (
    <Card className="col-span-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Activity Trends
        </CardTitle>
        <CardDescription>Cases, slides, and analyses over the last 14 days</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px]">
          <AreaChart data={formattedData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} className="text-muted-foreground" />
            <YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="analyses"
              stackId="1"
              stroke="hsl(var(--chart-3))"
              fill="hsl(var(--chart-3))"
              fillOpacity={0.4}
            />
            <Area
              type="monotone"
              dataKey="slides"
              stackId="1"
              stroke="hsl(var(--chart-2))"
              fill="hsl(var(--chart-2))"
              fillOpacity={0.4}
            />
            <Area
              type="monotone"
              dataKey="cases"
              stackId="1"
              stroke="hsl(var(--primary))"
              fill="hsl(var(--primary))"
              fillOpacity={0.4}
            />
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function SpecimenDistributionChart({ data }: { data: AnalyticsData["specimenDistribution"] }) {
  const chartConfig: ChartConfig = {};
  data.forEach((item, index) => {
    chartConfig[item.type] = {
      label: item.type.replace(/_/g, ' '),
      color: CHART_COLORS[index % CHART_COLORS.length],
    };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5" />
          Specimen Types
        </CardTitle>
        <CardDescription>Distribution of specimen types analyzed</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px]">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={40}
              outerRadius={80}
              dataKey="count"
              nameKey="type"
              label={({ type, count }) => `${type}: ${count}`}
              labelLine={false}
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <ChartTooltip content={<ChartTooltipContent />} />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function StainDistributionChart({ data }: { data: AnalyticsData["stainDistribution"] }) {
  const chartConfig: ChartConfig = {
    count: { label: "Count", color: "hsl(var(--primary))" },
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Layers className="h-5 w-5" />
          Stain Types
        </CardTitle>
        <CardDescription>Distribution of staining methods used</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px]">
          <BarChart data={data} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal />
            <XAxis type="number" tick={{ fontSize: 12 }} />
            <YAxis
              dataKey="type"
              type="category"
              tick={{ fontSize: 11 }}
              width={100}
              tickFormatter={(value) => value.replace(/_/g, ' ')}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function CaseStatusChart({ data }: { data: AnalyticsData["caseStatusDistribution"] }) {
  const statusColors: Record<string, string> = {
    pending: "hsl(var(--muted-foreground))",
    in_progress: "hsl(var(--chart-2))",
    completed: "hsl(var(--primary))",
    reviewed: "hsl(var(--chart-3))",
  };

  const chartConfig: ChartConfig = {};
  data.forEach((item) => {
    chartConfig[item.status] = {
      label: item.status.replace(/_/g, ' '),
      color: statusColors[item.status] || "hsl(var(--primary))",
    };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5" />
          Case Status
        </CardTitle>
        <CardDescription>Current status distribution of all cases</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px]">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              outerRadius={80}
              dataKey="count"
              nameKey="status"
              label={({ status, percent }) => `${status}: ${(percent * 100).toFixed(0)}%`}
              labelLine={false}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={statusColors[entry.status] || CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Pie>
            <ChartTooltip content={<ChartTooltipContent />} />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function MagnificationUsageChart({ data }: { data: AnalyticsData["magnificationUsage"] }) {
  const chartConfig: ChartConfig = {
    count: { label: "Slides", color: "hsl(var(--chart-2))" },
  };

  const sortedData = [...data].sort((a, b) => {
    const magOrder = ['4x', '10x', '20x', '40x', '100x'];
    return magOrder.indexOf(a.magnification) - magOrder.indexOf(b.magnification);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Microscope className="h-5 w-5" />
          Magnification Usage
        </CardTitle>
        <CardDescription>Slides by objective magnification</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px]">
          <BarChart data={sortedData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="magnification" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function ProcessingTimeChart({ data }: { data: AnalyticsData["processingTimes"] }) {
  const chartConfig: ChartConfig = {
    avgTime: { label: "Avg Time (s)", color: "hsl(var(--chart-3))" },
  };

  const formattedData = data.map(d => ({
    ...d,
    date: new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' }),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Processing Times
        </CardTitle>
        <CardDescription>Average analysis processing time (seconds)</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px]">
          <LineChart data={formattedData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} domain={[0, 'auto']} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line
              type="monotone"
              dataKey="avgTime"
              stroke="hsl(var(--chart-3))"
              strokeWidth={2}
              dot={{ fill: "hsl(var(--chart-3))", strokeWidth: 2 }}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function ModelUsageChart({ data }: { data: AnalyticsData["modelUsage"] }) {
  const chartConfig: ChartConfig = {
    count: { label: "Analyses", color: "hsl(var(--primary))" },
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          AI Model Usage
        </CardTitle>
        <CardDescription>Distribution of AI models used for analysis</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px]">
          <BarChart data={data} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal />
            <XAxis type="number" tick={{ fontSize: 12 }} />
            <YAxis
              dataKey="model"
              type="category"
              tick={{ fontSize: 11 }}
              width={100}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function AccuracyMetricsCard({ metrics }: { metrics: AnalyticsData["accuracyMetrics"] }) {
  const radarData = [
    { metric: "Precision", value: metrics.precision * 100, fullMark: 100 },
    { metric: "Recall", value: metrics.recall * 100, fullMark: 100 },
    { metric: "F1 Score", value: metrics.f1Score * 100, fullMark: 100 },
  ];

  const chartConfig: ChartConfig = {
    value: { label: "Score", color: "hsl(var(--primary))" },
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Model Accuracy Metrics
        </CardTitle>
        <CardDescription>AI diagnostic performance indicators</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-4 rounded-lg bg-muted/50">
            <div className="text-2xl font-bold font-mono text-primary" data-testid="metric-precision">
              {(metrics.precision * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-muted-foreground">Precision</div>
          </div>
          <div className="text-center p-4 rounded-lg bg-muted/50">
            <div className="text-2xl font-bold font-mono text-primary" data-testid="metric-recall">
              {(metrics.recall * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-muted-foreground">Recall</div>
          </div>
          <div className="text-center p-4 rounded-lg bg-muted/50">
            <div className="text-2xl font-bold font-mono text-primary" data-testid="metric-f1">
              {(metrics.f1Score * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-muted-foreground">F1 Score</div>
          </div>
        </div>
        <ChartContainer config={chartConfig} className="h-[200px]">
          <RadarChart data={radarData}>
            <PolarGrid className="stroke-muted" />
            <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12 }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
            <Radar
              name="Accuracy"
              dataKey="value"
              stroke="hsl(var(--primary))"
              fill="hsl(var(--primary))"
              fillOpacity={0.3}
            />
          </RadarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function DiagnosticCategoriesChart({ data }: { data: AnalyticsData["diagnosticCategories"] }) {
  const chartConfig: ChartConfig = {};
  data.forEach((item, index) => {
    chartConfig[item.category] = {
      label: item.category,
      color: CHART_COLORS[index % CHART_COLORS.length],
    };
  });

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="h-5 w-5" />
            Diagnostic Categories
          </CardTitle>
          <CardDescription>Distribution of diagnostic findings</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[250px] text-muted-foreground">
            No diagnostic data available yet
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gauge className="h-5 w-5" />
          Diagnostic Categories
        </CardTitle>
        <CardDescription>Distribution of diagnostic findings</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px]">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={40}
              outerRadius={80}
              dataKey="count"
              nameKey="category"
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export default function Analytics() {
  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics"],
  });

  const { data: feedbackStats, isLoading: feedbackLoading } = useQuery<FeedbackStats>({
    queryKey: ["/api/feedback/stats"],
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">Analytics Dashboard</h1>
          <p className="text-muted-foreground">Loading analytics data...</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-[250px] w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const totalActivity = analytics?.activityByDay.reduce((sum, d) => sum + d.cases + d.slides + d.analyses, 0) || 0;
  const totalAnalyses = analytics?.activityByDay.reduce((sum, d) => sum + d.analyses, 0) || 0;
  const totalSlides = analytics?.activityByDay.reduce((sum, d) => sum + d.slides, 0) || 0;
  const avgAccuracy = analytics?.accuracyMetrics
    ? ((analytics.accuracyMetrics.precision + analytics.accuracyMetrics.recall + analytics.accuracyMetrics.f1Score) / 3 * 100).toFixed(1)
    : "0";

  return (
    <ScrollArea className="h-full">
      <div className="flex flex-col gap-6 p-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold" data-testid="text-analytics-title">Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Comprehensive statistics, performance metrics, and diagnostic insights
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview" data-testid="tab-overview">
              <BarChart3 className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="performance" data-testid="tab-performance">
              <TrendingUp className="h-4 w-4 mr-2" />
              Performance
            </TabsTrigger>
            <TabsTrigger value="diagnostics" data-testid="tab-diagnostics">
              <Target className="h-4 w-4 mr-2" />
              Diagnostics
            </TabsTrigger>
            <TabsTrigger value="hitl" data-testid="tab-hitl">
              <UserCheck className="h-4 w-4 mr-2" />
              Human Review
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                title="Total Activity"
                value={totalActivity}
                subtitle="Events (30 days)"
                icon={Activity}
                trend={{ value: 12, positive: true }}
              />
              <MetricCard
                title="Slides Processed"
                value={totalSlides}
                subtitle="Last 30 days"
                icon={Microscope}
              />
              <MetricCard
                title="AI Analyses"
                value={totalAnalyses}
                subtitle="Completed analyses"
                icon={Brain}
              />
              <MetricCard
                title="Avg Accuracy"
                value={`${avgAccuracy}%`}
                subtitle="Model performance"
                icon={Target}
                trend={{ value: 2.3, positive: true }}
              />
            </div>

            {analytics && (
              <>
                <ActivityChart data={analytics.activityByDay} />
                
                <div className="grid gap-6 md:grid-cols-2">
                  <SpecimenDistributionChart data={analytics.specimenDistribution} />
                  <CaseStatusChart data={analytics.caseStatusDistribution} />
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="performance" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <MetricCard
                title="Avg Processing Time"
                value={analytics?.processingTimes?.length 
                  ? `${(analytics.processingTimes.reduce((sum, p) => sum + p.avgTime, 0) / analytics.processingTimes.filter(p => p.avgTime > 0).length || 1).toFixed(2)}s`
                  : "N/A"}
                subtitle="Per analysis"
                icon={Clock}
              />
              <MetricCard
                title="Models Used"
                value={analytics?.modelUsage?.length || 0}
                subtitle="Different AI models"
                icon={Brain}
              />
              <MetricCard
                title="Stain Types"
                value={analytics?.stainDistribution?.length || 0}
                subtitle="Unique staining methods"
                icon={FlaskConical}
              />
            </div>

            {analytics && (
              <div className="grid gap-6 md:grid-cols-2">
                <ProcessingTimeChart data={analytics.processingTimes} />
                <ModelUsageChart data={analytics.modelUsage} />
                <StainDistributionChart data={analytics.stainDistribution} />
                <MagnificationUsageChart data={analytics.magnificationUsage} />
              </div>
            )}
          </TabsContent>

          <TabsContent value="diagnostics" className="space-y-6">
            {analytics && (
              <>
                <div className="grid gap-6 md:grid-cols-2">
                  <AccuracyMetricsCard metrics={analytics.accuracyMetrics} />
                  <DiagnosticCategoriesChart data={analytics.diagnosticCategories} />
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Analysis Types Distribution</CardTitle>
                    <CardDescription>Breakdown of different analysis methods used</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {analytics.analysisTypes.length > 0 ? (
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                        {analytics.analysisTypes.map((item) => (
                          <div
                            key={item.type}
                            className="flex items-center justify-between p-4 rounded-lg border"
                          >
                            <div>
                              <div className="font-medium capitalize">{item.type.replace(/_/g, ' ')}</div>
                              <div className="text-sm text-muted-foreground">Analysis type</div>
                            </div>
                            <Badge variant="secondary" className="text-lg font-mono">
                              {item.count}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        No analysis data available yet. Run some AI analyses to see this data.
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Diagnostic Accuracy Summary</CardTitle>
                    <CardDescription>Performance metrics explanation</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="space-y-2">
                        <h4 className="font-medium">Precision</h4>
                        <p className="text-sm text-muted-foreground">
                          Measures how many of the positive predictions were actually correct.
                          High precision means fewer false positives.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-medium">Recall</h4>
                        <p className="text-sm text-muted-foreground">
                          Measures how many actual positives were correctly identified.
                          High recall means fewer missed cases.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-medium">F1 Score</h4>
                        <p className="text-sm text-muted-foreground">
                          Harmonic mean of precision and recall. Provides a balanced measure
                          of model performance.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          <TabsContent value="hitl" className="space-y-6" data-testid="tabcontent-hitl">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card data-testid="card-pending-reviews">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                  <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono" data-testid="value-pending-reviews">
                    {feedbackStats?.pendingReviews || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">Awaiting review</p>
                </CardContent>
              </Card>
              <Card data-testid="card-approval-rate">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                  <CardTitle className="text-sm font-medium">Approval Rate</CardTitle>
                  <ThumbsUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono" data-testid="value-approval-rate">
                    {feedbackStats?.totalReviews 
                      ? `${Math.round((feedbackStats.approvedCount / feedbackStats.totalReviews) * 100)}%`
                      : "N/A"}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {feedbackStats?.approvedCount || 0} approved
                    {feedbackStats?.approvedCount ? (
                      <span className="text-green-600 dark:text-green-400 ml-2">+5%</span>
                    ) : null}
                  </p>
                </CardContent>
              </Card>
              <Card data-testid="card-avg-rating">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                  <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
                  <Star className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono" data-testid="value-avg-rating">
                    {feedbackStats?.avgRating?.toFixed(1) || "N/A"}
                  </div>
                  <p className="text-xs text-muted-foreground">Out of 5 stars</p>
                </CardContent>
              </Card>
              <Card data-testid="card-correction-rate">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
                  <CardTitle className="text-sm font-medium">Correction Rate</CardTitle>
                  <Edit2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold font-mono" data-testid="value-correction-rate">
                    {`${Math.round((feedbackStats?.correctionRate || 0) * 100)}%`}
                  </div>
                  <p className="text-xs text-muted-foreground">Needed corrections</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card data-testid="card-review-distribution">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ThumbsUp className="h-5 w-5" />
                    Review Status Distribution
                  </CardTitle>
                  <CardDescription>Breakdown of AI output reviews</CardDescription>
                </CardHeader>
                <CardContent>
                  {feedbackStats && feedbackStats.totalReviews > 0 ? (
                    <ChartContainer data-testid="chart-review-distribution" config={{
                      approved: { label: "Approved", color: "hsl(var(--chart-2))" },
                      rejected: { label: "Rejected", color: "hsl(var(--destructive))" },
                      pending: { label: "Pending", color: "hsl(var(--muted-foreground))" },
                    }} className="h-[250px]">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Approved", value: feedbackStats.approvedCount, fill: "hsl(var(--chart-2))" },
                            { name: "Rejected", value: feedbackStats.rejectedCount, fill: "hsl(var(--destructive))" },
                            { name: "Pending", value: feedbackStats.pendingReviews, fill: "hsl(var(--muted-foreground))" },
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {[
                            { fill: "hsl(var(--chart-2))" },
                            { fill: "hsl(var(--destructive))" },
                            { fill: "hsl(var(--muted-foreground))" },
                          ].map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Pie>
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <ChartLegend content={<ChartLegendContent />} />
                      </PieChart>
                    </ChartContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <UserCheck className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="font-medium mb-2">No Reviews Yet</h3>
                      <p className="text-sm text-muted-foreground">
                        Complete some AI analyses and provide feedback to see review statistics.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-quality-metrics">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="h-5 w-5" />
                    Quality Metrics
                  </CardTitle>
                  <CardDescription>AI output quality indicators</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between" data-testid="metric-avg-rating-display">
                      <span className="text-sm font-medium">Average Rating</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= Math.round(feedbackStats?.avgRating || 0)
                                ? "fill-amber-400 text-amber-400"
                                : "text-muted-foreground"
                            }`}
                            data-testid={`star-${star}`}
                          />
                        ))}
                        <span className="ml-2 text-sm font-mono" data-testid="value-rating-display">
                          {feedbackStats?.avgRating?.toFixed(1) || "N/A"}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-2" data-testid="metric-approval-rate">
                      <div className="flex items-center justify-between text-sm">
                        <span>Approval Rate</span>
                        <span className="font-mono" data-testid="value-approval-rate-display">
                          {feedbackStats?.totalReviews 
                            ? `${Math.round((feedbackStats.approvedCount / feedbackStats.totalReviews) * 100)}%`
                            : "N/A"}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden" data-testid="progress-approval-rate">
                        <div
                          className="h-full bg-green-500 transition-all"
                          style={{
                            width: feedbackStats?.totalReviews
                              ? `${(feedbackStats.approvedCount / feedbackStats.totalReviews) * 100}%`
                              : "0%",
                          }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2" data-testid="metric-correction-rate">
                      <div className="flex items-center justify-between text-sm">
                        <span>Correction Rate</span>
                        <span className="font-mono" data-testid="value-correction-rate-display">
                          {`${Math.round((feedbackStats?.correctionRate || 0) * 100)}%`}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden" data-testid="progress-correction-rate">
                        <div
                          className="h-full bg-amber-500 transition-all"
                          style={{
                            width: `${(feedbackStats?.correctionRate || 0) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2" data-testid="metric-rejection-rate">
                      <div className="flex items-center justify-between text-sm">
                        <span>Rejection Rate</span>
                        <span className="font-mono" data-testid="value-rejection-rate-display">
                          {feedbackStats?.totalReviews 
                            ? `${Math.round((feedbackStats.rejectedCount / feedbackStats.totalReviews) * 100)}%`
                            : "N/A"}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden" data-testid="progress-rejection-rate">
                        <div
                          className="h-full bg-red-500 transition-all"
                          style={{
                            width: feedbackStats?.totalReviews
                              ? `${(feedbackStats.rejectedCount / feedbackStats.totalReviews) * 100}%`
                              : "0%",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card data-testid="card-hitl-overview">
              <CardHeader>
                <CardTitle>HITL Overview</CardTitle>
                <CardDescription>Human-in-the-Loop review system metrics and insights</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2" data-testid="overview-approved">
                    <h4 className="font-medium flex items-center gap-2">
                      <ThumbsUp className="h-4 w-4 text-green-500" />
                      Approved Reviews
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      AI outputs that were verified as correct by human reviewers. These contribute
                      positively to RLHF training datasets.
                    </p>
                    <p className="text-2xl font-bold font-mono" data-testid="value-approved-count">
                      {feedbackStats?.approvedCount || 0}
                    </p>
                  </div>
                  <div className="space-y-2" data-testid="overview-rejected">
                    <h4 className="font-medium flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-red-500" />
                      Rejected Reviews
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      AI outputs that were deemed incorrect. These help identify model weaknesses
                      and training gaps.
                    </p>
                    <p className="text-2xl font-bold font-mono" data-testid="value-rejected-count">
                      {feedbackStats?.rejectedCount || 0}
                    </p>
                  </div>
                  <div className="space-y-2" data-testid="overview-corrections">
                    <h4 className="font-medium flex items-center gap-2">
                      <Edit2 className="h-4 w-4 text-amber-500" />
                      Corrections Provided
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Reviews where pathologists provided corrected outputs. These are valuable
                      for supervised fine-tuning.
                    </p>
                    <p className="text-2xl font-bold font-mono" data-testid="value-corrections-count">
                      {feedbackStats?.totalReviews 
                        ? Math.round(feedbackStats.totalReviews * (feedbackStats.correctionRate || 0))
                        : 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ScrollArea>
  );
}
