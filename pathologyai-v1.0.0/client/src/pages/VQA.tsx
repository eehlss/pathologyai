import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useSearch, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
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
  Brain,
  Image,
  Loader2,
  HelpCircle,
  Lightbulb,
  Target,
  Microscope,
  FileImage,
  CheckCircle2,
  History,
  Sparkles,
} from "lucide-react";
import type { Slide, Analysis } from "@shared/schema";

const VQA_EXAMPLES = [
  { question: "What is the predominant cell type?", category: "Cell Identification" },
  { question: "Are there any blast cells visible?", category: "Cell Identification" },
  { question: "Describe the nuclear-to-cytoplasmic ratio", category: "Morphology" },
  { question: "Is there evidence of toxic granulation?", category: "Morphology" },
  { question: "Count the neutrophils in this field", category: "Quantitative" },
  { question: "What is the estimated WBC differential?", category: "Quantitative" },
  { question: "Are red blood cells normocytic?", category: "RBC Analysis" },
  { question: "Is there polychromasia present?", category: "RBC Analysis" },
];

function VQAResult({ analysis }: { analysis: Analysis }) {
  return (
    <Card className="hover-elevate" data-testid={`vqa-result-${analysis.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">{analysis.prompt}</span>
          </div>
          {analysis.confidenceScore && (
            <Badge variant="secondary" className="shrink-0">
              {(analysis.confidenceScore * 100).toFixed(0)}% confident
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-start gap-2 mb-3">
          <Lightbulb className="h-4 w-4 text-muted-foreground mt-0.5" />
          <p className="text-sm text-muted-foreground">{analysis.response}</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Brain className="h-3 w-3" />
            {analysis.model}
          </span>
          {analysis.processingTime && (
            <span>{analysis.processingTime}ms</span>
          )}
          <span>
            {analysis.createdAt ? new Date(analysis.createdAt).toLocaleString() : ""}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function RegionSelector({
  imageSrc,
  onRegionSelect,
}: {
  imageSrc: string;
  onRegionSelect: (region: { x: number; y: number; width: number; height: number }) => void;
}) {
  const [isSelecting, setIsSelecting] = useState(false);
  const [startPoint, setStartPoint] = useState({ x: 0, y: 0 });
  const [currentRegion, setCurrentRegion] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const imageRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setStartPoint({ x, y });
    setIsSelecting(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isSelecting || !imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCurrentRegion({
      x: Math.min(startPoint.x, x),
      y: Math.min(startPoint.y, y),
      width: Math.abs(x - startPoint.x),
      height: Math.abs(y - startPoint.y),
    });
  };

  const handleMouseUp = () => {
    if (currentRegion && currentRegion.width > 2 && currentRegion.height > 2) {
      onRegionSelect(currentRegion);
    }
    setIsSelecting(false);
  };

  return (
    <div
      ref={imageRef}
      className="relative aspect-video bg-muted rounded-lg overflow-hidden cursor-crosshair"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => setIsSelecting(false)}
    >
      <img
        src={imageSrc}
        alt="Slide for VQA"
        className="h-full w-full object-contain"
        draggable={false}
      />
      {currentRegion && (
        <div
          className="absolute border-2 border-primary bg-primary/20 pointer-events-none"
          style={{
            left: `${currentRegion.x}%`,
            top: `${currentRegion.y}%`,
            width: `${currentRegion.width}%`,
            height: `${currentRegion.height}%`,
          }}
        />
      )}
      <div className="absolute bottom-2 right-2 bg-background/90 backdrop-blur px-2 py-1 rounded text-xs flex items-center gap-1">
        <Target className="h-3 w-3" />
        {currentRegion ? "Region selected" : "Click and drag to select"}
      </div>
    </div>
  );
}

export default function VQA() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const preselectedSlideId = params.get("slideId");

  const [selectedSlideId, setSelectedSlideId] = useState<string>(preselectedSlideId || "");
  const [question, setQuestion] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  const { toast } = useToast();

  const { data: slides } = useQuery<Slide[]>({
    queryKey: ["/api/slides"],
  });

  const selectedSlide = slides?.find((s) => s.id === selectedSlideId);

  const { data: analyses, isLoading: analysesLoading } = useQuery<Analysis[]>({
    queryKey: ["/api/slides", selectedSlideId, "vqa"],
    enabled: !!selectedSlideId,
  });

  const askQuestionMutation = useMutation({
    mutationFn: async (data: { question: string; region?: typeof selectedRegion }) => {
      const res = await apiRequest("POST", "/api/vqa", {
        slideId: selectedSlideId,
        question: data.question,
        region: data.region,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/slides", selectedSlideId, "vqa"] });
      setQuestion("");
      setSelectedRegion(null);
      toast({
        title: "Analysis complete",
        description: "Your question has been answered.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to analyze",
        variant: "destructive",
      });
    },
  });

  const handleAsk = () => {
    if (!question.trim() || !selectedSlideId) return;
    askQuestionMutation.mutate({ question: question.trim(), region: selectedRegion ?? undefined });
  };

  const handleExampleClick = (exampleQuestion: string) => {
    setQuestion(exampleQuestion);
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-vqa-title">Visual Question Answering</h1>
        <p className="text-muted-foreground">
          Ask specific questions about regions of interest in pathology slides
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Slide</CardTitle>
              <CardDescription>Choose a slide for analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={selectedSlideId} onValueChange={setSelectedSlideId}>
                <SelectTrigger data-testid="select-slide-vqa">
                  <Image className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Select a slide..." />
                </SelectTrigger>
                <SelectContent>
                  {slides?.map((slide) => (
                    <SelectItem key={slide.id} value={slide.id}>
                      <div className="flex items-center gap-2">
                        <span className="truncate">{slide.originalFilename}</span>
                        <Badge variant="outline" className="text-xs">
                          {slide.magnification || "?"}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {selectedSlide ? (
            <Card>
              <CardHeader>
                <CardTitle>Region of Interest</CardTitle>
                <CardDescription>
                  Optionally select a specific region to focus the analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RegionSelector
                  imageSrc={`/objects/${(selectedSlide.enhancedPath || selectedSlide.objectPath).replace("/objects/", "")}`}
                  onRegionSelect={setSelectedRegion}
                />
                {selectedRegion && (
                  <div className="mt-3 flex items-center justify-between">
                    <Badge variant="secondary" className="gap-1">
                      <Target className="h-3 w-3" />
                      Region: {selectedRegion.width.toFixed(0)}% x {selectedRegion.height.toFixed(0)}%
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedRegion(null)}
                    >
                      Clear selection
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-12">
                <div className="flex flex-col items-center justify-center text-center">
                  <Microscope className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Slide Selected</h3>
                  <p className="text-muted-foreground max-w-sm">
                    Select a slide from the dropdown to start visual question answering analysis.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Ask a Question</CardTitle>
              <CardDescription>
                Enter your question about the slide or selected region
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <Input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAsk()}
                  placeholder="e.g., What cell types are visible in this region?"
                  disabled={!selectedSlideId || askQuestionMutation.isPending}
                  data-testid="input-vqa-question"
                />
                <Button
                  onClick={handleAsk}
                  disabled={!question.trim() || !selectedSlideId || askQuestionMutation.isPending}
                  data-testid="button-ask"
                >
                  {askQuestionMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="mr-2 h-4 w-4" />
                  )}
                  Analyze
                </Button>
              </div>

              {askQuestionMutation.isPending && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing with AI vision model...
                  </div>
                  <Progress value={66} className="h-1.5" />
                </div>
              )}
            </CardContent>
          </Card>

          {selectedSlideId && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Analysis History
                  </CardTitle>
                  <CardDescription>Previous VQA results for this slide</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {analysesLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-24 w-full" />
                    ))}
                  </div>
                ) : analyses && analyses.length > 0 ? (
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-4">
                      {analyses.map((analysis) => (
                        <VQAResult key={analysis.id} analysis={analysis} />
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Brain className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-2">No Analysis Yet</h3>
                    <p className="text-sm text-muted-foreground">
                      Ask a question to start analyzing the slide
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Example Questions</CardTitle>
              <CardDescription>Click to use as your question</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(
                  VQA_EXAMPLES.reduce((acc, ex) => {
                    if (!acc[ex.category]) acc[ex.category] = [];
                    acc[ex.category].push(ex.question);
                    return acc;
                  }, {} as Record<string, string[]>)
                ).map(([category, questions]) => (
                  <div key={category}>
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                      {category}
                    </Label>
                    <div className="mt-1.5 space-y-1.5">
                      {questions.map((q) => (
                        <Button
                          key={q}
                          variant="ghost"
                          size="sm"
                          onClick={() => handleExampleClick(q)}
                          className="w-full justify-start text-left h-auto py-2"
                          disabled={!selectedSlideId}
                        >
                          <HelpCircle className="mr-2 h-3 w-3 shrink-0 text-muted-foreground" />
                          <span className="text-sm">{q}</span>
                        </Button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-primary" />
                VQA Capabilities
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <span>Cell type identification and counting</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <span>Morphological feature analysis</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <span>Abnormality detection</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <span>Region-specific queries</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  <span>Differential count estimation</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
