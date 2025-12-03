import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Database,
  Plus,
  Play,
  Pause,
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Brain,
  BarChart3,
  Trash2,
  Settings,
  Upload,
  FolderOpen,
  Layers,
  Activity,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import type { TrainingDataset, TrainingJob, ModelRegistry } from "@shared/schema";

const DATASET_TYPES = [
  { value: "cell_classification", label: "Cell Classification", description: "For classifying different cell types" },
  { value: "morphology", label: "Morphology Analysis", description: "For analyzing cell morphology features" },
  { value: "differential", label: "WBC Differential", description: "For white blood cell differential counts" },
];

const BASE_MODELS = [
  { value: "gpt-4o", label: "GPT-4o", description: "OpenAI vision model" },
  { value: "gpt-4o-mini", label: "GPT-4o Mini", description: "Faster, cost-effective" },
  { value: "vit-base", label: "ViT Base", description: "Vision Transformer" },
  { value: "resnet50", label: "ResNet-50", description: "Classic CNN architecture" },
];

const datasetFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  datasetType: z.string().min(1, "Dataset type is required"),
});

const trainingJobFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  datasetId: z.string().min(1, "Dataset is required"),
  baseModel: z.string().min(1, "Base model is required"),
  epochs: z.coerce.number().min(1).max(100).default(10),
  batchSize: z.coerce.number().min(1).max(256).default(32),
  learningRate: z.string().default("0.001"),
});

function DatasetStatusBadge({ status }: { status: string }) {
  const config: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; icon: React.ElementType }> = {
    draft: { variant: "secondary", icon: FolderOpen },
    ready: { variant: "default", icon: CheckCircle2 },
    training: { variant: "outline", icon: Loader2 },
    archived: { variant: "secondary", icon: Database },
  };

  const { variant, icon: Icon } = config[status] || config.draft;

  return (
    <Badge variant={variant} className="gap-1">
      <Icon className={`h-3 w-3 ${status === "training" ? "animate-spin" : ""}`} />
      {status}
    </Badge>
  );
}

function TrainingStatusBadge({ status }: { status: string }) {
  const config: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; icon: React.ElementType }> = {
    pending: { variant: "secondary", icon: Clock },
    preparing: { variant: "outline", icon: Settings },
    training: { variant: "outline", icon: Loader2 },
    completed: { variant: "default", icon: CheckCircle2 },
    failed: { variant: "destructive", icon: XCircle },
    cancelled: { variant: "secondary", icon: Pause },
  };

  const { variant, icon: Icon } = config[status] || config.pending;

  return (
    <Badge variant={variant} className="gap-1">
      <Icon className={`h-3 w-3 ${status === "training" || status === "preparing" ? "animate-spin" : ""}`} />
      {status}
    </Badge>
  );
}

function DatasetCard({ dataset, onDelete }: { dataset: TrainingDataset; onDelete: () => void }) {
  const categories = dataset.categories as Record<string, number> | null;
  
  return (
    <Card data-testid={`dataset-card-${dataset.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Database className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <CardTitle className="text-base">{dataset.name}</CardTitle>
              <CardDescription className="text-xs">
                {DATASET_TYPES.find((t) => t.value === dataset.datasetType)?.label || dataset.datasetType}
              </CardDescription>
            </div>
          </div>
          <DatasetStatusBadge status={dataset.status || "draft"} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {dataset.description && (
          <p className="text-sm text-muted-foreground">{dataset.description}</p>
        )}
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Total Samples</p>
            <p className="text-lg font-semibold font-mono">{dataset.sampleCount || 0}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Labeled</p>
            <p className="text-lg font-semibold font-mono">{dataset.labeledCount || 0}</p>
          </div>
        </div>

        {categories && Object.keys(categories).length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Categories</p>
            <div className="flex flex-wrap gap-1">
              {Object.entries(categories).slice(0, 5).map(([key, value]) => (
                <Badge key={key} variant="outline" className="text-xs">
                  {key}: {value}
                </Badge>
              ))}
              {Object.keys(categories).length > 5 && (
                <Badge variant="secondary" className="text-xs">
                  +{Object.keys(categories).length - 5} more
                </Badge>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="flex-1">
            <Upload className="mr-2 h-4 w-4" />
            Add Samples
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDelete}
            data-testid={`button-delete-dataset-${dataset.id}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function TrainingJobCard({ job, onStart, onDelete }: { 
  job: TrainingJob; 
  onStart: () => void;
  onDelete: () => void;
}) {
  const { toast } = useToast();
  const metrics = job.metrics as Record<string, number> | null;
  
  return (
    <Card data-testid={`training-job-card-${job.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Brain className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <CardTitle className="text-base">{job.name}</CardTitle>
              <CardDescription className="text-xs">
                Base: {BASE_MODELS.find((m) => m.value === job.baseModel)?.label || job.baseModel}
              </CardDescription>
            </div>
          </div>
          <TrainingStatusBadge status={job.status || "pending"} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {(job.status === "training" || job.status === "preparing") && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Progress</span>
              <span className="font-mono">{job.progress || 0}%</span>
            </div>
            <Progress value={job.progress || 0} className="h-2" />
            {metrics && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <TrendingDown className="h-3 w-3 text-green-500" />
                  <span className="text-muted-foreground">Loss:</span>
                  <span className="font-mono">{metrics.loss?.toFixed(4)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className="h-3 w-3 text-blue-500" />
                  <span className="text-muted-foreground">Acc:</span>
                  <span className="font-mono">{(metrics.accuracy * 100)?.toFixed(1)}%</span>
                </div>
              </div>
            )}
          </div>
        )}

        {job.status === "failed" && job.error && (
          <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            <XCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{job.error}</span>
          </div>
        )}

        {job.status === "completed" && metrics && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Final Metrics</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted p-3">
                <p className="text-xs text-muted-foreground">Accuracy</p>
                <p className="text-lg font-bold text-green-600">
                  {((metrics.finalAccuracy || metrics.accuracy) * 100).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-lg bg-muted p-3">
                <p className="text-xs text-muted-foreground">Loss</p>
                <p className="text-lg font-bold font-mono">
                  {(metrics.finalLoss || metrics.loss)?.toFixed(4)}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span>Epochs: {job.epochs}</span>
          <span>Batch: {job.batchSize}</span>
          <span>LR: {job.learningRate}</span>
        </div>

        {job.startedAt && (
          <div className="text-xs text-muted-foreground">
            Started: {new Date(job.startedAt).toLocaleString()}
            {job.completedAt && (
              <span className="ml-2">
                Duration: {Math.round((new Date(job.completedAt).getTime() - new Date(job.startedAt).getTime()) / 1000)}s
              </span>
            )}
          </div>
        )}

        <div className="flex gap-2">
          {job.status === "pending" && (
            <Button size="sm" onClick={onStart} data-testid={`button-start-training-${job.id}`}>
              <Play className="mr-2 h-4 w-4" />
              Start Training
            </Button>
          )}
          {(job.status === "pending" || job.status === "completed" || job.status === "failed") && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onDelete}
              data-testid={`button-delete-training-${job.id}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Training() {
  const [datasetDialogOpen, setDatasetDialogOpen] = useState(false);
  const [jobDialogOpen, setJobDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: datasets, isLoading: datasetsLoading } = useQuery<TrainingDataset[]>({
    queryKey: ["/api/training/datasets"],
  });

  const { data: trainingJobs, isLoading: jobsLoading } = useQuery<TrainingJob[]>({
    queryKey: ["/api/training/jobs"],
    refetchInterval: 2000,
  });

  const { data: models } = useQuery<ModelRegistry[]>({
    queryKey: ["/api/models"],
  });

  const datasetForm = useForm<z.infer<typeof datasetFormSchema>>({
    resolver: zodResolver(datasetFormSchema),
    defaultValues: {
      name: "",
      description: "",
      datasetType: "",
    },
  });

  const jobForm = useForm<z.infer<typeof trainingJobFormSchema>>({
    resolver: zodResolver(trainingJobFormSchema),
    defaultValues: {
      name: "",
      datasetId: "",
      baseModel: "",
      epochs: 10,
      batchSize: 32,
      learningRate: "0.001",
    },
  });

  const createDatasetMutation = useMutation({
    mutationFn: async (data: z.infer<typeof datasetFormSchema>) => {
      const res = await apiRequest("POST", "/api/training/datasets", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/training/datasets"] });
      setDatasetDialogOpen(false);
      datasetForm.reset();
      toast({
        title: "Dataset created",
        description: "Your training dataset has been created.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create dataset",
        variant: "destructive",
      });
    },
  });

  const deleteDatasetMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/training/datasets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/training/datasets"] });
      toast({
        title: "Dataset deleted",
        description: "The dataset has been deleted.",
      });
    },
  });

  const createJobMutation = useMutation({
    mutationFn: async (data: z.infer<typeof trainingJobFormSchema>) => {
      const res = await apiRequest("POST", "/api/training/jobs", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/training/jobs"] });
      setJobDialogOpen(false);
      jobForm.reset();
      toast({
        title: "Training job created",
        description: "Your training job has been queued.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create training job",
        variant: "destructive",
      });
    },
  });

  const startJobMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/training/jobs/${id}/start`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/training/jobs"] });
      toast({
        title: "Training started",
        description: "The training job is now running.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start training",
        variant: "destructive",
      });
    },
  });

  const deleteJobMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/training/jobs/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/training/jobs"] });
      toast({
        title: "Job deleted",
        description: "The training job has been deleted.",
      });
    },
  });

  const runningJobs = trainingJobs?.filter((j) => j.status === "training" || j.status === "preparing") || [];
  const pendingJobs = trainingJobs?.filter((j) => j.status === "pending") || [];
  const completedJobs = trainingJobs?.filter((j) => j.status === "completed" || j.status === "failed") || [];

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-training-title">Model Fine-Tuning</h1>
          <p className="text-muted-foreground">
            Manage datasets and train custom AI models for pathology analysis
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Database className="h-4 w-4 text-primary" />
              Datasets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{datasets?.length || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Loader2 className={`h-4 w-4 text-primary ${runningJobs.length > 0 ? "animate-spin" : ""}`} />
              Training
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
            <p className="text-2xl font-bold">{pendingJobs.length}</p>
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

      <Tabs defaultValue="datasets" className="space-y-6">
        <TabsList>
          <TabsTrigger value="datasets" data-testid="tab-datasets">
            <Database className="mr-2 h-4 w-4" />
            Datasets
          </TabsTrigger>
          <TabsTrigger value="training" data-testid="tab-training">
            <Brain className="mr-2 h-4 w-4" />
            Training Jobs
          </TabsTrigger>
          <TabsTrigger value="monitoring" data-testid="tab-monitoring">
            <Activity className="mr-2 h-4 w-4" />
            Monitoring
          </TabsTrigger>
        </TabsList>

        <TabsContent value="datasets" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={datasetDialogOpen} onOpenChange={setDatasetDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-new-dataset">
                  <Plus className="mr-2 h-4 w-4" />
                  New Dataset
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Training Dataset</DialogTitle>
                  <DialogDescription>
                    Create a new dataset for fine-tuning AI models
                  </DialogDescription>
                </DialogHeader>
                <Form {...datasetForm}>
                  <form onSubmit={datasetForm.handleSubmit((data) => createDatasetMutation.mutate(data))} className="space-y-4">
                    <FormField
                      control={datasetForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Cell Classification Dataset v1" {...field} data-testid="input-dataset-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={datasetForm.control}
                      name="datasetType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Dataset Type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-dataset-type">
                                <SelectValue placeholder="Select type..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {DATASET_TYPES.map((type) => (
                                <SelectItem key={type.value} value={type.value}>
                                  {type.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            {DATASET_TYPES.find((t) => t.value === field.value)?.description}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={datasetForm.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Describe your dataset..." {...field} data-testid="input-dataset-description" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <DialogFooter>
                      <Button variant="outline" type="button" onClick={() => setDatasetDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={createDatasetMutation.isPending} data-testid="button-create-dataset">
                        {createDatasetMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Create Dataset
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {datasetsLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-64" />
              ))}
            </div>
          ) : datasets && datasets.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {datasets.map((dataset) => (
                <DatasetCard
                  key={dataset.id}
                  dataset={dataset}
                  onDelete={() => deleteDatasetMutation.mutate(dataset.id)}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Database className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="font-medium mb-2">No Datasets</h3>
                <p className="text-sm text-muted-foreground text-center mb-4">
                  Create a dataset to start collecting training data for your AI models.
                </p>
                <Button variant="outline" onClick={() => setDatasetDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Dataset
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="training" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={jobDialogOpen} onOpenChange={setJobDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-new-training-job">
                  <Plus className="mr-2 h-4 w-4" />
                  New Training Job
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Create Training Job</DialogTitle>
                  <DialogDescription>
                    Configure a new model training job
                  </DialogDescription>
                </DialogHeader>
                <Form {...jobForm}>
                  <form onSubmit={jobForm.handleSubmit((data) => createJobMutation.mutate(data))} className="space-y-4">
                    <FormField
                      control={jobForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Job Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Cell Classifier Training v1" {...field} data-testid="input-job-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={jobForm.control}
                      name="datasetId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Dataset</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-training-dataset">
                                <SelectValue placeholder="Select dataset..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {datasets?.map((ds) => (
                                <SelectItem key={ds.id} value={ds.id}>
                                  {ds.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={jobForm.control}
                      name="baseModel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Base Model</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-base-model">
                                <SelectValue placeholder="Select model..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {BASE_MODELS.map((model) => (
                                <SelectItem key={model.value} value={model.value}>
                                  {model.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            {BASE_MODELS.find((m) => m.value === field.value)?.description}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={jobForm.control}
                        name="epochs"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Epochs</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 10)}
                                data-testid="input-epochs"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={jobForm.control}
                        name="batchSize"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Batch Size</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 32)}
                                data-testid="input-batch-size"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={jobForm.control}
                        name="learningRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Learning Rate</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-learning-rate" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <DialogFooter>
                      <Button variant="outline" type="button" onClick={() => setJobDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={createJobMutation.isPending} data-testid="button-create-training-job">
                        {createJobMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Create Job
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {jobsLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[...Array(2)].map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))}
            </div>
          ) : trainingJobs && trainingJobs.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {trainingJobs.map((job) => (
                <TrainingJobCard
                  key={job.id}
                  job={job}
                  onStart={() => startJobMutation.mutate(job.id)}
                  onDelete={() => deleteJobMutation.mutate(job.id)}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Brain className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="font-medium mb-2">No Training Jobs</h3>
                <p className="text-sm text-muted-foreground text-center mb-4">
                  Create a training job to start fine-tuning AI models.
                </p>
                <Button variant="outline" onClick={() => setJobDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Training Job
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="monitoring" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Training Metrics
              </CardTitle>
              <CardDescription>
                Real-time training progress and performance metrics
              </CardDescription>
            </CardHeader>
            <CardContent>
              {runningJobs.length > 0 ? (
                <div className="space-y-6">
                  {runningJobs.map((job) => {
                    const metrics = job.metrics as Record<string, number> | null;
                    return (
                      <div key={job.id} className="space-y-4 rounded-lg border p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium">{job.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              {job.baseModel} • Epoch {metrics?.epoch || 0}/{metrics?.totalEpochs || job.epochs}
                            </p>
                          </div>
                          <TrainingStatusBadge status={job.status || "pending"} />
                        </div>
                        <Progress value={job.progress || 0} className="h-3" />
                        {metrics && (
                          <div className="grid grid-cols-4 gap-4">
                            <div className="space-y-1">
                              <p className="text-xs text-muted-foreground">Training Loss</p>
                              <p className="text-lg font-mono font-bold text-orange-500">
                                {metrics.loss?.toFixed(4)}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs text-muted-foreground">Training Accuracy</p>
                              <p className="text-lg font-mono font-bold text-green-500">
                                {(metrics.accuracy * 100)?.toFixed(1)}%
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs text-muted-foreground">Validation Loss</p>
                              <p className="text-lg font-mono font-bold text-orange-400">
                                {metrics.validationLoss?.toFixed(4)}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs text-muted-foreground">Val Accuracy</p>
                              <p className="text-lg font-mono font-bold text-green-400">
                                {(metrics.validationAccuracy * 100)?.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="font-medium mb-2">No Active Training</h3>
                  <p className="text-sm text-muted-foreground">
                    Start a training job to see real-time metrics here.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {completedJobs.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Completed Jobs</CardTitle>
                <CardDescription>Recent training results</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-4">
                    {completedJobs.map((job) => {
                      const metrics = job.metrics as Record<string, number> | null;
                      return (
                        <div key={job.id} className="flex items-center justify-between rounded-lg border p-4">
                          <div>
                            <h4 className="font-medium">{job.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              {job.completedAt ? new Date(job.completedAt).toLocaleString() : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            {job.status === "completed" && metrics && (
                              <div className="text-right">
                                <p className="text-sm font-medium text-green-600">
                                  {((metrics.finalAccuracy || metrics.accuracy) * 100).toFixed(1)}% accuracy
                                </p>
                              </div>
                            )}
                            <TrainingStatusBadge status={job.status || "pending"} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
