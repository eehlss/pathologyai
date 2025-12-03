import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Bot,
  Plus,
  Play,
  Pause,
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Zap,
  Image,
  Brain,
  FileText,
  Trash2,
  RefreshCw,
  AlertCircle,
  UserCheck,
  ThumbsUp,
  ThumbsDown,
  Star,
  Edit2,
  Eye,
  MessageSquare,
  Download,
  ClipboardList,
} from "lucide-react";
import type { AutomationJob, Case, HumanFeedback } from "@shared/schema";

const JOB_TYPES = [
  {
    value: "batch_analysis",
    label: "Batch AI Analysis",
    description: "Run AI analysis on multiple slides",
    icon: Brain,
  },
  {
    value: "enhancement",
    label: "Image Enhancement",
    description: "Apply super-resolution to slides",
    icon: Image,
  },
  {
    value: "export",
    label: "Report Export",
    description: "Generate analysis reports",
    icon: FileText,
  },
];

function JobStatusBadge({ status }: { status: string }) {
  const config: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; icon: React.ElementType }> = {
    queued: { variant: "secondary", icon: Clock },
    running: { variant: "outline", icon: Loader2 },
    completed: { variant: "default", icon: CheckCircle2 },
    failed: { variant: "destructive", icon: XCircle },
    cancelled: { variant: "secondary", icon: Pause },
  };

  const { variant, icon: Icon } = config[status] || config.queued;

  return (
    <Badge variant={variant} className="gap-1">
      <Icon className={`h-3 w-3 ${status === "running" ? "animate-spin" : ""}`} />
      {status}
    </Badge>
  );
}

function JobCard({ job }: { job: AutomationJob }) {
  const { toast } = useToast();
  
  const cancelMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/automation/${job.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automation"] });
      toast({
        title: "Job cancelled",
        description: "The automation job has been cancelled.",
      });
    },
  });

  const startMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/automation/${job.id}/start`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automation"] });
      toast({
        title: "Job started",
        description: "The automation job is now running.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to start job",
        description: error.message || "Unknown error",
        variant: "destructive",
      });
    },
  });

  const jobType = JOB_TYPES.find((t) => t.value === job.jobType);
  const Icon = jobType?.icon || Bot;

  const resultsString = job.results
    ? typeof job.results === "object"
      ? JSON.stringify(job.results).slice(0, 100)
      : String(job.results)
    : "";

  return (
    <Card data-testid={`job-card-${job.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Icon className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <CardTitle className="text-base">{jobType?.label || job.jobType}</CardTitle>
              <CardDescription className="text-xs">
                {job.createdAt ? new Date(job.createdAt).toLocaleString() : ""}
              </CardDescription>
            </div>
          </div>
          <JobStatusBadge status={job.status || "queued"} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {job.status === "running" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Progress</span>
              <span className="font-mono">{job.progress || 0}%</span>
            </div>
            <Progress value={job.progress || 0} className="h-2" />
          </div>
        )}

        {job.status === "failed" && job.error && (
          <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{job.error}</span>
          </div>
        )}

        {job.status === "completed" && Boolean(job.results) && (
          <div className="rounded-lg bg-muted p-3">
            <p className="text-sm font-medium mb-1">Results</p>
            <p className="text-xs text-muted-foreground">{resultsString}</p>
          </div>
        )}

        {job.startedAt && (
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>Started: {new Date(job.startedAt).toLocaleTimeString()}</span>
            {job.completedAt && (
              <span>
                Duration: {Math.round((new Date(job.completedAt).getTime() - new Date(job.startedAt).getTime()) / 1000)}s
              </span>
            )}
          </div>
        )}

        {job.status === "queued" && (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => startMutation.mutate()}
              disabled={startMutation.isPending}
              data-testid={`button-start-job-${job.id}`}
            >
              {startMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Play className="mr-2 h-4 w-4" />
              )}
              Start
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
              data-testid={`button-cancel-job-${job.id}`}
            >
              <XCircle className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </div>
        )}
        {job.status === "running" && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => cancelMutation.mutate()}
            disabled={cancelMutation.isPending}
            data-testid={`button-cancel-job-${job.id}`}
          >
            <Pause className="mr-2 h-4 w-4" />
            Cancel
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

// HITL Review Status Badge
function ReviewStatusBadge({ status }: { status: string }) {
  const config: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; label: string }> = {
    pending: { variant: "outline", label: "Pending Review" },
    approved: { variant: "default", label: "Approved" },
    rejected: { variant: "destructive", label: "Rejected" },
    needs_correction: { variant: "secondary", label: "Needs Correction" },
  };

  const { variant, label } = config[status] || config.pending;
  return <Badge variant={variant}>{label}</Badge>;
}

// Star Rating Component
function StarRating({ value, onChange, readOnly = false }: { 
  value: number; 
  onChange?: (rating: number) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readOnly}
          className={`${readOnly ? 'cursor-default' : 'cursor-pointer hover-elevate'} transition-colors`}
          onClick={() => !readOnly && onChange?.(star)}
          data-testid={`star-rating-${star}`}
        >
          <Star
            className={`h-5 w-5 ${star <= value ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'}`}
          />
        </button>
      ))}
    </div>
  );
}

// HITL Review Dialog for a completed job
function HITLReviewDialog({ 
  job, 
  existingFeedback,
  onClose 
}: { 
  job: AutomationJob; 
  existingFeedback?: HumanFeedback | null;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [isCorrect, setIsCorrect] = useState<boolean | null>(existingFeedback?.isCorrect ?? null);
  const [correction, setCorrection] = useState(existingFeedback?.correction || "");
  const [rating, setRating] = useState(existingFeedback?.rating || 0);
  const [feedbackText, setFeedbackText] = useState(existingFeedback?.feedbackText || "");

  const submitFeedback = useMutation({
    mutationFn: async (data: {
      sourceType: string;
      sourceId: string;
      originalOutput: string;
      isCorrect: boolean;
      correction: string;
      rating: number;
      feedbackText: string;
      reviewStatus: string;
    }) => {
      if (existingFeedback) {
        const res = await apiRequest("PATCH", `/api/feedback/${existingFeedback.id}`, data);
        return res.json();
      }
      const res = await apiRequest("POST", "/api/feedback", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      toast({
        title: existingFeedback ? "Feedback updated" : "Feedback submitted",
        description: "Your review has been recorded for RLHF training.",
      });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (status: "approved" | "rejected" | "needs_correction") => {
    submitFeedback.mutate({
      sourceType: "automation_job",
      sourceId: job.id,
      originalOutput: JSON.stringify(job.results),
      isCorrect: status === "approved",
      correction,
      rating,
      feedbackText,
      reviewStatus: status,
    });
  };

  const resultsDisplay = job.results
    ? typeof job.results === "object"
      ? JSON.stringify(job.results, null, 2)
      : String(job.results)
    : "No results available";

  const jobType = JOB_TYPES.find((t) => t.value === job.jobType);

  return (
    <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-primary" />
          Human Review - {jobType?.label || job.jobType}
        </DialogTitle>
        <DialogDescription>
          Review the AI-generated results and provide feedback for RLHF training
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-6 py-4">
        <div className="space-y-2">
          <Label className="text-sm font-medium">AI Output</Label>
          <ScrollArea className="h-48 rounded-lg border bg-muted/50 p-4">
            <pre className="text-xs font-mono whitespace-pre-wrap">{resultsDisplay}</pre>
          </ScrollArea>
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium">Is the output correct?</Label>
          <div className="flex gap-3">
            <Button
              variant={isCorrect === true ? "default" : "outline"}
              size="sm"
              onClick={() => setIsCorrect(true)}
              className="gap-2"
              data-testid="button-correct"
            >
              <ThumbsUp className="h-4 w-4" />
              Correct
            </Button>
            <Button
              variant={isCorrect === false ? "destructive" : "outline"}
              size="sm"
              onClick={() => setIsCorrect(false)}
              className="gap-2"
              data-testid="button-incorrect"
            >
              <ThumbsDown className="h-4 w-4" />
              Incorrect
            </Button>
          </div>
        </div>

        {isCorrect === false && (
          <div className="space-y-2">
            <Label className="text-sm font-medium">Provide Correction</Label>
            <Textarea
              value={correction}
              onChange={(e) => setCorrection(e.target.value)}
              placeholder="Describe the correct output or what was wrong..."
              className="min-h-[100px]"
              data-testid="input-correction"
            />
          </div>
        )}

        <div className="space-y-2">
          <Label className="text-sm font-medium">Quality Rating</Label>
          <StarRating value={rating} onChange={setRating} />
          <p className="text-xs text-muted-foreground">
            Rate the overall quality of the AI output (1-5 stars)
          </p>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium">Additional Comments</Label>
          <Textarea
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Any additional feedback for model improvement..."
            className="min-h-[80px]"
            data-testid="input-feedback"
          />
        </div>
      </div>

      <DialogFooter className="flex-col sm:flex-row gap-2">
        <Button variant="outline" onClick={onClose} className="w-full sm:w-auto" data-testid="button-cancel-review">
          Cancel
        </Button>
        <div className="flex gap-2 w-full sm:w-auto">
          {isCorrect === false && correction && (
            <Button
              variant="secondary"
              onClick={() => handleSubmit("needs_correction")}
              disabled={submitFeedback.isPending}
              className="flex-1"
              data-testid="button-submit-correction"
            >
              {submitFeedback.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Edit2 className="mr-2 h-4 w-4" />
              )}
              Submit with Correction
            </Button>
          )}
          {isCorrect === true && (
            <Button
              onClick={() => handleSubmit("approved")}
              disabled={submitFeedback.isPending}
              className="flex-1"
              data-testid="button-approve"
            >
              {submitFeedback.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              Approve
            </Button>
          )}
          {isCorrect === false && !correction && (
            <Button
              variant="destructive"
              onClick={() => handleSubmit("rejected")}
              disabled={submitFeedback.isPending}
              className="flex-1"
              data-testid="button-reject"
            >
              {submitFeedback.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="mr-2 h-4 w-4" />
              )}
              Reject
            </Button>
          )}
        </div>
      </DialogFooter>
    </DialogContent>
  );
}

// Reviewable Job Card with HITL actions
function ReviewableJobCard({ job }: { job: AutomationJob }) {
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);

  const { data: existingFeedback } = useQuery<HumanFeedback[]>({
    queryKey: ["/api/feedback/source", "automation_job", job.id],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/feedback/source/automation_job/${job.id}`);
      if (!res.ok) return [];
      return res.json();
    },
  });

  const feedback = existingFeedback?.[0];
  const jobType = JOB_TYPES.find((t) => t.value === job.jobType);
  const Icon = jobType?.icon || Bot;

  const resultsString = job.results
    ? typeof job.results === "object"
      ? JSON.stringify(job.results).slice(0, 80)
      : String(job.results).slice(0, 80)
    : "";

  return (
    <>
      <Card data-testid={`reviewable-job-card-${job.id}`} className="hover-elevate">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                <Icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <CardTitle className="text-sm">{jobType?.label || job.jobType}</CardTitle>
                <CardDescription className="text-xs">
                  {job.completedAt ? new Date(job.completedAt).toLocaleString() : ""}
                </CardDescription>
              </div>
            </div>
            {feedback ? (
              <ReviewStatusBadge status={feedback.reviewStatus || "pending"} />
            ) : (
              <Badge variant="outline" className="gap-1">
                <Eye className="h-3 w-3" />
                Needs Review
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="pb-3">
          {resultsString && (
            <p className="text-xs text-muted-foreground font-mono truncate mb-3">
              {resultsString}...
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            {feedback?.rating ? (
              <StarRating value={feedback.rating} readOnly />
            ) : (
              <span className="text-xs text-muted-foreground">Not rated</span>
            )}
            <Button
              size="sm"
              variant={feedback ? "outline" : "default"}
              onClick={() => setReviewDialogOpen(true)}
              data-testid={`button-review-job-${job.id}`}
            >
              {feedback ? (
                <>
                  <Edit2 className="mr-2 h-3 w-3" />
                  Edit Review
                </>
              ) : (
                <>
                  <ClipboardList className="mr-2 h-3 w-3" />
                  Review
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        {reviewDialogOpen && (
          <HITLReviewDialog 
            job={job} 
            existingFeedback={feedback}
            onClose={() => setReviewDialogOpen(false)} 
          />
        )}
      </Dialog>
    </>
  );
}

// HITL Statistics Component
function HITLStatsPanel() {
  const { data: stats, isLoading } = useQuery<{
    totalReviews: number;
    pendingReviews: number;
    approvedCount: number;
    rejectedCount: number;
    avgRating: number;
    correctionRate: number;
  }>({
    queryKey: ["/api/feedback/stats"],
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  const approvalRate = stats && stats.totalReviews > 0
    ? Math.round((stats.approvedCount / stats.totalReviews) * 100)
    : 0;

  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Eye className="h-4 w-4 text-muted-foreground" />
            Pending
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{stats?.pendingReviews || 0}</p>
          <p className="text-xs text-muted-foreground">awaiting review</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            Approval Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{approvalRate}%</p>
          <p className="text-xs text-muted-foreground">{stats?.approvedCount || 0} approved</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-400" />
            Avg. Rating
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{stats?.avgRating?.toFixed(1) || "N/A"}</p>
          <p className="text-xs text-muted-foreground">out of 5 stars</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Edit2 className="h-4 w-4 text-primary" />
            Correction Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{Math.round((stats?.correctionRate || 0) * 100)}%</p>
          <p className="text-xs text-muted-foreground">needed corrections</p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Automation() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedJobType, setSelectedJobType] = useState<string>("");
  const [selectedCases, setSelectedCases] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("jobs");
  const { toast } = useToast();

  const { data: jobs, isLoading } = useQuery<AutomationJob[]>({
    queryKey: ["/api/automation"],
  });

  const { data: cases } = useQuery<Case[]>({
    queryKey: ["/api/cases"],
  });

  const { data: allFeedback } = useQuery<HumanFeedback[]>({
    queryKey: ["/api/feedback"],
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/feedback/export");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      toast({
        title: "Feedback exported",
        description: `Exported ${data.exportedCount} feedback records for RLHF training.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Export failed",
        description: error.message || "Failed to export feedback",
        variant: "destructive",
      });
    },
  });

  const createJobMutation = useMutation({
    mutationFn: async (data: { jobType: string; config: object }) => {
      const res = await apiRequest("POST", "/api/automation", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automation"] });
      setCreateDialogOpen(false);
      setSelectedJobType("");
      setSelectedCases([]);
      toast({
        title: "Job created",
        description: "Your automation job has been queued.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create job",
        variant: "destructive",
      });
    },
  });

  const handleCreateJob = () => {
    if (!selectedJobType) return;
    createJobMutation.mutate({
      jobType: selectedJobType,
      config: { caseIds: selectedCases },
    });
  };

  const runningJobs = jobs?.filter((j) => j.status === "running") || [];
  const queuedJobs = jobs?.filter((j) => j.status === "queued") || [];
  const completedJobs = jobs?.filter((j) => j.status === "completed" || j.status === "failed") || [];
  const reviewableJobs = completedJobs.filter((j) => j.status === "completed");

  const pendingReviewJobs = reviewableJobs.filter((job) => {
    const hasFeedback = allFeedback?.some(f => f.sourceId === job.id);
    return !hasFeedback;
  });

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-automation-title">Automation</h1>
          <p className="text-muted-foreground">
            Manage automated workflows and human-in-the-loop oversight
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-new-job">
              <Plus className="mr-2 h-4 w-4" />
              New Job
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Automation Job</DialogTitle>
              <DialogDescription>
                Configure a new automated processing job
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Job Type</Label>
                <Select value={selectedJobType} onValueChange={setSelectedJobType}>
                  <SelectTrigger data-testid="select-job-type">
                    <SelectValue placeholder="Select job type..." />
                  </SelectTrigger>
                  <SelectContent>
                    {JOB_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        <div className="flex items-center gap-2">
                          <type.icon className="h-4 w-4" />
                          <span>{type.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedJobType && (
                  <p className="text-xs text-muted-foreground">
                    {JOB_TYPES.find((t) => t.value === selectedJobType)?.description}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Select Cases</Label>
                <ScrollArea className="h-48 rounded-md border p-3">
                  {cases?.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center gap-3 py-2"
                    >
                      <Checkbox
                        id={c.id}
                        checked={selectedCases.includes(c.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedCases([...selectedCases, c.id]);
                          } else {
                            setSelectedCases(selectedCases.filter((id) => id !== c.id));
                          }
                        }}
                      />
                      <label htmlFor={c.id} className="flex-1 cursor-pointer text-sm">
                        {c.patientName || c.accessionNumber || c.id}
                        <span className="ml-2 text-xs text-muted-foreground">
                          {c.specimenType?.replace("_", " ")}
                        </span>
                      </label>
                    </div>
                  ))}
                </ScrollArea>
                <p className="text-xs text-muted-foreground">
                  {selectedCases.length} case(s) selected
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateJob}
                disabled={!selectedJobType || selectedCases.length === 0 || createJobMutation.isPending}
                data-testid="button-create-job"
              >
                {createJobMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Create Job
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="jobs" className="gap-2" data-testid="tab-jobs">
            <Bot className="h-4 w-4" />
            Jobs
          </TabsTrigger>
          <TabsTrigger value="review" className="gap-2" data-testid="tab-review">
            <UserCheck className="h-4 w-4" />
            Human Review
            {pendingReviewJobs.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 min-w-5 justify-center">
                {pendingReviewJobs.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Running
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{runningJobs.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  Queued
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{queuedJobs.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Completed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{completedJobs.length}</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Active Jobs</CardTitle>
                <CardDescription>Running and queued automation jobs</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-4">
                    {[...Array(2)].map((_, i) => (
                      <Skeleton key={i} className="h-32" />
                    ))}
                  </div>
                ) : [...runningJobs, ...queuedJobs].length > 0 ? (
                  <div className="space-y-4">
                    {[...runningJobs, ...queuedJobs].map((job) => (
                      <JobCard key={job.id} job={job} />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Bot className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-2">No Active Jobs</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Create a new automation job to process slides in batch.
                    </p>
                    <Button variant="outline" onClick={() => setCreateDialogOpen(true)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Job
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>Job History</CardTitle>
                  <CardDescription>Completed and failed jobs</CardDescription>
                </div>
                {completedJobs.length > 0 && (
                  <Button variant="ghost" size="sm">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Clear
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-24" />
                    ))}
                  </div>
                ) : completedJobs.length > 0 ? (
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-4">
                      {completedJobs.map((job) => (
                        <JobCard key={job.id} job={job} />
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Clock className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-2">No History</h3>
                    <p className="text-sm text-muted-foreground">
                      Completed jobs will appear here.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                Quick Actions
              </CardTitle>
              <CardDescription>Common automation workflows</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                {JOB_TYPES.map((type) => (
                  <div
                    key={type.value}
                    className="flex items-center gap-4 rounded-lg border p-4 hover-elevate cursor-pointer"
                    onClick={() => {
                      setSelectedJobType(type.value);
                      setCreateDialogOpen(true);
                    }}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <type.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{type.label}</p>
                      <p className="text-sm text-muted-foreground">{type.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="review" className="space-y-6">
          <HITLStatsPanel />

          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Human-in-the-Loop Review</h2>
              <p className="text-sm text-muted-foreground">
                Review AI outputs, provide corrections, and contribute to RLHF training
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => exportMutation.mutate()}
              disabled={exportMutation.isPending}
              data-testid="button-export-feedback"
            >
              {exportMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Export for RLHF
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5 text-primary" />
                  Pending Reviews
                </CardTitle>
                <CardDescription>Jobs awaiting human verification</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingReviewJobs.length > 0 ? (
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-3">
                      {pendingReviewJobs.map((job) => (
                        <ReviewableJobCard key={job.id} job={job} />
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <CheckCircle2 className="h-12 w-12 text-green-500 mb-4" />
                    <h3 className="font-medium mb-2">All Caught Up</h3>
                    <p className="text-sm text-muted-foreground">
                      No pending reviews. Great work!
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  Recent Feedback
                </CardTitle>
                <CardDescription>Your latest review contributions</CardDescription>
              </CardHeader>
              <CardContent>
                {allFeedback && allFeedback.length > 0 ? (
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-3">
                      {allFeedback.slice(0, 10).map((fb) => (
                        <div
                          key={fb.id}
                          className="rounded-lg border p-3 space-y-2"
                          data-testid={`feedback-item-${fb.id}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="outline" className="text-xs">
                              {fb.sourceType?.replace("_", " ")}
                            </Badge>
                            <ReviewStatusBadge status={fb.reviewStatus || "pending"} />
                          </div>
                          {fb.rating && (
                            <StarRating value={fb.rating} readOnly />
                          )}
                          {fb.feedbackText && (
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {fb.feedbackText}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {fb.createdAt ? new Date(fb.createdAt).toLocaleString() : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-2">No Feedback Yet</h3>
                    <p className="text-sm text-muted-foreground">
                      Review completed jobs to provide feedback.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
