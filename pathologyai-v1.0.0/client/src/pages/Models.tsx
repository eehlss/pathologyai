import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Layers,
  Plus,
  Brain,
  Cpu,
  Zap,
  Settings,
  Play,
  Pause,
  CheckCircle2,
  XCircle,
  Loader2,
  BarChart3,
  FileCode,
  Database,
  ArrowRight,
} from "lucide-react";
import type { ModelRegistry } from "@shared/schema";

const modelFormSchema = z.object({
  name: z.string().min(1, "Model name is required"),
  modelType: z.string().min(1, "Model type is required"),
  version: z.string().min(1, "Version is required"),
  description: z.string().optional(),
  basePath: z.string().optional(),
});

type ModelFormData = z.infer<typeof modelFormSchema>;

const BUILTIN_MODELS = [
  {
    id: "gpt-4o",
    name: "GPT-4o Vision",
    type: "Multimodal LLM",
    description: "State-of-the-art multimodal model for pathology analysis, VQA, and visual reasoning",
    status: "active",
    capabilities: ["Cell Classification", "Morphology Analysis", "VQA", "OCR", "Differential Count"],
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o Mini",
    type: "Multimodal LLM",
    description: "Faster, cost-effective model for quick analyses and simple queries",
    status: "active",
    capabilities: ["Basic Classification", "Simple VQA", "Preliminary Analysis"],
  },
];

function ModelCard({
  model,
  isBuiltin = false,
}: {
  model: ModelRegistry | typeof BUILTIN_MODELS[0];
  isBuiltin?: boolean;
}) {
  const statusColors: Record<string, string> = {
    active: "bg-green-500",
    inactive: "bg-gray-400",
    training: "bg-yellow-500",
    failed: "bg-red-500",
  };

  const statusIcons: Record<string, React.ElementType> = {
    active: CheckCircle2,
    inactive: Pause,
    training: Loader2,
    failed: XCircle,
  };

  const status = "status" in model ? model.status || "inactive" : "active";
  const StatusIcon = statusIcons[status] || Pause;

  return (
    <Card className="hover-elevate" data-testid={`model-card-${model.id || model.name}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              {isBuiltin ? (
                <Brain className="h-5 w-5 text-primary" />
              ) : (
                <Cpu className="h-5 w-5 text-primary" />
              )}
            </div>
            <div>
              <CardTitle className="text-base">{model.name}</CardTitle>
              <CardDescription className="text-xs">
                {"modelType" in model ? model.modelType : model.type}
              </CardDescription>
            </div>
          </div>
          <Badge
            variant={status === "active" ? "default" : "secondary"}
            className="gap-1"
          >
            <StatusIcon className={`h-3 w-3 ${status === "training" ? "animate-spin" : ""}`} />
            {status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {model.description}
        </p>

        {"capabilities" in model && (
          <div className="flex flex-wrap gap-1.5">
            {model.capabilities.map((cap) => (
              <Badge key={cap} variant="outline" className="text-xs">
                {cap}
              </Badge>
            ))}
          </div>
        )}

        {"metrics" in model && model.metrics && (
          <div className="grid grid-cols-3 gap-2 text-center">
            {Object.entries(model.metrics as Record<string, number>).slice(0, 3).map(([key, value]) => (
              <div key={key} className="rounded-md bg-muted p-2">
                <p className="text-xs text-muted-foreground">{key}</p>
                <p className="font-medium">{typeof value === "number" ? value.toFixed(2) : String(value)}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          {isBuiltin ? (
            <Button variant="outline" size="sm" className="flex-1">
              <Settings className="mr-2 h-4 w-4" />
              Configure
            </Button>
          ) : (
            <>
              <Button
                variant={status === "active" ? "outline" : "default"}
                size="sm"
                className="flex-1"
              >
                {status === "active" ? (
                  <>
                    <Pause className="mr-2 h-4 w-4" />
                    Deactivate
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    Activate
                  </>
                )}
              </Button>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Models() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<ModelFormData>({
    resolver: zodResolver(modelFormSchema),
    defaultValues: {
      name: "",
      modelType: "",
      version: "1.0.0",
      description: "",
      basePath: "",
    },
  });

  const { data: customModels, isLoading } = useQuery<ModelRegistry[]>({
    queryKey: ["/api/models"],
  });

  const createModelMutation = useMutation({
    mutationFn: async (data: ModelFormData) => {
      const res = await apiRequest("POST", "/api/models", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
      setCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Model registered",
        description: "Custom model has been added to the registry.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to register model",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ModelFormData) => {
    createModelMutation.mutate(data);
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-models-title">AI Models</h1>
          <p className="text-muted-foreground">
            Manage built-in and custom fine-tuned models for pathology analysis
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={(open) => {
          setCreateDialogOpen(open);
          if (!open) form.reset();
        }}>
          <DialogTrigger asChild>
            <Button data-testid="button-register-model">
              <Plus className="mr-2 h-4 w-4" />
              Register Model
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register Custom Model</DialogTitle>
              <DialogDescription>
                Add a custom fine-tuned model for pathology analysis
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Model Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., BlastCell-ViT-v1" {...field} data-testid="input-model-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="modelType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Model Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-model-type">
                            <SelectValue placeholder="Select type..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="vit">Vision Transformer (ViT)</SelectItem>
                          <SelectItem value="classification">Classification Model</SelectItem>
                          <SelectItem value="segmentation">Segmentation Model</SelectItem>
                          <SelectItem value="multimodal">Multimodal Model</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="version"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Version</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., 1.0.0" {...field} data-testid="input-model-version" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Model description and capabilities..."
                          className="resize-none"
                          {...field}
                          data-testid="input-model-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="basePath"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Model Path / Endpoint</FormLabel>
                      <FormControl>
                        <Input placeholder="Path to model weights or API endpoint" {...field} data-testid="input-model-path" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createModelMutation.isPending} data-testid="button-submit-model">
                    {createModelMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Register
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="builtin">
        <TabsList>
          <TabsTrigger value="builtin">Built-in Models</TabsTrigger>
          <TabsTrigger value="custom">Custom Models</TabsTrigger>
          <TabsTrigger value="training">Fine-Tuning</TabsTrigger>
        </TabsList>

        <TabsContent value="builtin" className="mt-6">
          <div className="grid gap-6 md:grid-cols-2">
            {BUILTIN_MODELS.map((model) => (
              <ModelCard key={model.id} model={model} isBuiltin />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="custom" className="mt-6">
          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2">
              {[...Array(2)].map((_, i) => (
                <Skeleton key={i} className="h-64" />
              ))}
            </div>
          ) : customModels && customModels.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2">
              {customModels.map((model) => (
                <ModelCard key={model.id} model={model} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Layers className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Custom Models</h3>
                <p className="text-muted-foreground text-center max-w-sm mb-4">
                  Register your first custom model to enable specialized pathology analysis.
                </p>
                <Button onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Register Model
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="training" className="mt-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-primary" />
                  Fine-Tuning Pipeline
                </CardTitle>
                <CardDescription>
                  Train custom models on your annotated pathology data
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4 rounded-lg border p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <Database className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Dataset Preparation</p>
                    <p className="text-sm text-muted-foreground">
                      Upload annotated slides for training
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Configure
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>

                <div className="flex items-center gap-4 rounded-lg border p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <FileCode className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Model Architecture</p>
                    <p className="text-sm text-muted-foreground">
                      Select ViT or custom architecture
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Configure
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>

                <div className="flex items-center gap-4 rounded-lg border p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <BarChart3 className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Training Monitor</p>
                    <p className="text-sm text-muted-foreground">
                      Track training progress and metrics
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    View
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Training Jobs</CardTitle>
                <CardDescription>Recent and active training sessions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Cpu className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="font-medium mb-2">No Active Training</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mb-4">
                    Start a new training job to fine-tune models on your pathology data.
                  </p>
                  <Button variant="outline">
                    <Plus className="mr-2 h-4 w-4" />
                    New Training Job
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
