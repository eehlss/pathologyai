import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Move,
  Circle,
  Square,
  Pencil,
  Type,
  MousePointer2,
  Sun,
  Contrast,
  Download,
  Share2,
  Brain,
  MessageSquare,
  ChevronLeft,
  FileImage,
  ArrowLeft,
  Layers,
  Loader2,
} from "lucide-react";
import type { Slide, Annotation, Analysis } from "@shared/schema";
import { CELL_TYPES } from "@shared/schema";

type Tool = "pan" | "select" | "circle" | "rectangle" | "freehand" | "text";

function ViewerToolbar({
  activeTool,
  onToolChange,
  zoom,
  onZoomChange,
  brightness,
  onBrightnessChange,
  contrast,
  onContrastChange,
  onReset,
  onFitToScreen,
}: {
  activeTool: Tool;
  onToolChange: (tool: Tool) => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  brightness: number;
  onBrightnessChange: (brightness: number) => void;
  contrast: number;
  onContrastChange: (contrast: number) => void;
  onReset: () => void;
  onFitToScreen: () => void;
}) {
  const tools: { id: Tool; icon: React.ElementType; label: string }[] = [
    { id: "pan", icon: Move, label: "Pan" },
    { id: "select", icon: MousePointer2, label: "Select" },
    { id: "circle", icon: Circle, label: "Circle" },
    { id: "rectangle", icon: Square, label: "Rectangle" },
    { id: "freehand", icon: Pencil, label: "Freehand" },
    { id: "text", icon: Type, label: "Text" },
  ];

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-background/95 backdrop-blur border px-4 py-2 shadow-lg z-10">
      <div className="flex items-center gap-1 border-r pr-2">
        {tools.map((tool) => (
          <Tooltip key={tool.id}>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant={activeTool === tool.id ? "default" : "ghost"}
                onClick={() => onToolChange(tool.id)}
                data-testid={`tool-${tool.id}`}
              >
                <tool.icon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{tool.label}</TooltipContent>
          </Tooltip>
        ))}
      </div>

      <div className="flex items-center gap-2 border-r pr-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon" variant="ghost" onClick={() => onZoomChange(Math.max(25, zoom - 25))} data-testid="button-zoom-out">
              <ZoomOut className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Zoom Out</TooltipContent>
        </Tooltip>
        <span className="text-sm font-mono w-12 text-center">{zoom}%</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon" variant="ghost" onClick={() => onZoomChange(Math.min(400, zoom + 25))} data-testid="button-zoom-in">
              <ZoomIn className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Zoom In</TooltipContent>
        </Tooltip>
      </div>

      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon" variant="ghost" onClick={onFitToScreen} data-testid="button-fit">
              <Maximize2 className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Fit to Screen</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon" variant="ghost" onClick={onReset} data-testid="button-reset">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Reset View</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}

function SlideMetadataPanel({ slide }: { slide: Slide }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Filename</p>
        <p className="text-sm font-medium truncate">{slide.originalFilename}</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Magnification</p>
          <Badge variant="secondary">{slide.magnification || "Unknown"}</Badge>
        </div>
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Stain</p>
          <Badge variant="secondary">{slide.stainType || "Unknown"}</Badge>
        </div>
      </div>
      {slide.width && slide.height && (
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Dimensions</p>
          <p className="text-sm font-mono">{slide.width} x {slide.height}</p>
        </div>
      )}
      <div>
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">File Size</p>
        <p className="text-sm font-mono">{(slide.fileSize / 1024 / 1024).toFixed(2)} MB</p>
      </div>
      {slide.isEnhanced && (
        <Badge className="w-full justify-center">
          Enhanced
        </Badge>
      )}
    </div>
  );
}

function AnnotationsPanel({ annotations }: { annotations: Annotation[] }) {
  if (annotations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <Layers className="h-8 w-8 text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">No annotations yet</p>
        <p className="text-xs text-muted-foreground mt-1">Use the tools to mark regions</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[300px]">
      <div className="space-y-2 pr-4">
        {annotations.map((ann) => {
          const cellType = CELL_TYPES.find((c) => c.value === ann.cellType);
          return (
            <div
              key={ann.id}
              className="flex items-center gap-3 rounded-lg border p-3 hover-elevate cursor-pointer"
            >
              <div
                className="h-4 w-4 rounded-full"
                style={{ backgroundColor: ann.color || cellType?.color || "#888" }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {ann.label || cellType?.label || ann.annotationType}
                </p>
                {ann.notes && (
                  <p className="text-xs text-muted-foreground truncate">{ann.notes}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}

function AnalysisPanel({ slideId }: { slideId: string }) {
  const { toast } = useToast();
  const [selectedType, setSelectedType] = useState<string>("full_analysis");
  
  const { data: analyses, isLoading } = useQuery<Analysis[]>({
    queryKey: ["/api/slides", slideId, "analyses"],
  });

  const analyzeMutation = useMutation({
    mutationFn: async (analysisType: string) => {
      const res = await apiRequest("POST", `/api/slides/${slideId}/analyze`, { analysisType });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/slides", slideId, "analyses"] });
      toast({
        title: "Analysis Complete",
        description: "AI analysis has been completed successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze slide",
        variant: "destructive",
      });
    },
  });

  const analysisTypes = [
    { value: "full_analysis", label: "Full Analysis" },
    { value: "cell_classification", label: "Cell Classification" },
    { value: "morphology", label: "Morphology" },
    { value: "differential", label: "WBC Differential" },
    { value: "diagnostic", label: "Diagnostic" },
  ];

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground uppercase tracking-wide">Run AI Analysis</p>
        <div className="flex flex-wrap gap-1">
          {analysisTypes.map((type) => (
            <Badge
              key={type.value}
              variant={selectedType === type.value ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => setSelectedType(type.value)}
              data-testid={`analysis-type-${type.value}`}
            >
              {type.label}
            </Badge>
          ))}
        </div>
        <Button
          size="sm"
          className="w-full"
          onClick={() => analyzeMutation.mutate(selectedType)}
          disabled={analyzeMutation.isPending}
          data-testid="button-run-analysis"
        >
          {analyzeMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Brain className="mr-2 h-4 w-4" />
              Analyze Slide
            </>
          )}
        </Button>
      </div>

      {(!analyses || analyses.length === 0) ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Brain className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">No analyses yet</p>
          <p className="text-xs text-muted-foreground">Run an analysis above to get started</p>
        </div>
      ) : (
        <ScrollArea className="h-[250px]">
          <div className="space-y-3 pr-4">
            {analyses.map((analysis) => (
              <div key={analysis.id} className="rounded-lg border p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-xs">{analysis.analysisType?.replace("_", " ")}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {analysis.createdAt ? new Date(analysis.createdAt).toLocaleDateString() : ""}
                  </span>
                </div>
                {analysis.response && (
                  <p className="text-sm text-muted-foreground line-clamp-4">{analysis.response}</p>
                )}
                {analysis.confidenceScore && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Confidence:</span>
                    <Badge variant="secondary" className="text-xs">{(analysis.confidenceScore * 100).toFixed(0)}%</Badge>
                  </div>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}

export default function Viewer() {
  const [, params] = useRoute("/viewer/:id");
  const slideId = params?.id;

  const [zoom, setZoom] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [activeTool, setActiveTool] = useState<Tool>("pan");
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const { data: slide, isLoading } = useQuery<Slide>({
    queryKey: ["/api/slides", slideId],
    enabled: !!slideId,
  });

  const { data: annotations } = useQuery<Annotation[]>({
    queryKey: ["/api/slides", slideId, "annotations"],
    enabled: !!slideId,
  });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (activeTool === "pan") {
      setIsPanning(true);
      setPanStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    }
  }, [activeTool, position]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning && activeTool === "pan") {
      setPosition({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
    }
  }, [isPanning, activeTool, panStart]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -10 : 10;
    setZoom((prev) => Math.min(400, Math.max(25, prev + delta)));
  }, []);

  const resetView = () => {
    setZoom(100);
    setBrightness(100);
    setContrast(100);
    setPosition({ x: 0, y: 0 });
  };

  const fitToScreen = () => {
    if (containerRef.current && imageRef.current) {
      const containerWidth = containerRef.current.clientWidth;
      const containerHeight = containerRef.current.clientHeight;
      const imageWidth = imageRef.current.naturalWidth;
      const imageHeight = imageRef.current.naturalHeight;
      
      const scaleX = containerWidth / imageWidth;
      const scaleY = containerHeight / imageHeight;
      const scale = Math.min(scaleX, scaleY) * 100;
      
      setZoom(Math.min(100, Math.round(scale)));
      setPosition({ x: 0, y: 0 });
    }
  };

  if (!slideId) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <FileImage className="h-16 w-16 text-muted-foreground" />
        <p className="text-muted-foreground">Select a slide to view</p>
        <Link href="/cases">
          <Button variant="outline">Browse Cases</Button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-full">
        <div className="flex-1 flex items-center justify-center">
          <Skeleton className="h-96 w-96" />
        </div>
        <div className="w-80 border-l p-4 space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  if (!slide) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <FileImage className="h-16 w-16 text-muted-foreground" />
        <p className="text-muted-foreground">Slide not found</p>
        <Link href="/cases">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Cases
          </Button>
        </Link>
      </div>
    );
  }

  const imageUrl = slide.enhancedPath || slide.objectPath;

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between border-b px-4 py-2">
          <div className="flex items-center gap-4">
            <Link href={`/cases/${slide.caseId}`}>
              <Button variant="ghost" size="sm">
                <ChevronLeft className="mr-1 h-4 w-4" />
                Back to Case
              </Button>
            </Link>
            <div>
              <p className="font-medium truncate max-w-xs">{slide.originalFilename}</p>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">{slide.magnification || "Unknown"}</Badge>
                {slide.isEnhanced && <Badge className="text-xs">Enhanced</Badge>}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/chat?slideId=${slideId}`}>
              <Button variant="outline" size="sm" data-testid="button-ai-chat">
                <MessageSquare className="mr-2 h-4 w-4" />
                AI Chat
              </Button>
            </Link>
            <Link href={`/vqa?slideId=${slideId}`}>
              <Button variant="outline" size="sm" data-testid="button-vqa">
                <Brain className="mr-2 h-4 w-4" />
                VQA
              </Button>
            </Link>
            <Button variant="outline" size="icon" data-testid="button-download">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div
          ref={containerRef}
          className="relative flex-1 overflow-hidden bg-muted/50"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          style={{ cursor: activeTool === "pan" ? (isPanning ? "grabbing" : "grab") : "crosshair" }}
          data-testid="viewer-canvas"
        >
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${zoom / 100})`,
              transformOrigin: "center center",
            }}
          >
            <img
              ref={imageRef}
              src={`/objects/${imageUrl.replace("/objects/", "")}`}
              alt={slide.originalFilename}
              className="max-w-none"
              style={{
                filter: `brightness(${brightness}%) contrast(${contrast}%)`,
              }}
              draggable={false}
              onLoad={fitToScreen}
            />
          </div>

          <ViewerToolbar
            activeTool={activeTool}
            onToolChange={setActiveTool}
            zoom={zoom}
            onZoomChange={setZoom}
            brightness={brightness}
            onBrightnessChange={setBrightness}
            contrast={contrast}
            onContrastChange={setContrast}
            onReset={resetView}
            onFitToScreen={fitToScreen}
          />
        </div>
      </div>

      <div className="w-80 border-l flex flex-col">
        <Tabs defaultValue="metadata" className="flex-1 flex flex-col">
          <TabsList className="w-full rounded-none border-b">
            <TabsTrigger value="metadata" className="flex-1">Info</TabsTrigger>
            <TabsTrigger value="annotations" className="flex-1">Annotations</TabsTrigger>
            <TabsTrigger value="analysis" className="flex-1">Analysis</TabsTrigger>
          </TabsList>
          <div className="flex-1 overflow-auto p-4">
            <TabsContent value="metadata" className="mt-0">
              <SlideMetadataPanel slide={slide} />
            </TabsContent>
            <TabsContent value="annotations" className="mt-0">
              <AnnotationsPanel annotations={annotations || []} />
            </TabsContent>
            <TabsContent value="analysis" className="mt-0">
              <AnalysisPanel slideId={slideId} />
            </TabsContent>
          </div>
        </Tabs>

        <div className="border-t p-4 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm flex items-center gap-2">
                <Sun className="h-4 w-4" />
                Brightness
              </span>
              <span className="text-sm font-mono">{brightness}%</span>
            </div>
            <Slider
              value={[brightness]}
              onValueChange={([v]) => setBrightness(v)}
              min={50}
              max={150}
              step={5}
              data-testid="slider-brightness"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm flex items-center gap-2">
                <Contrast className="h-4 w-4" />
                Contrast
              </span>
              <span className="text-sm font-mono">{contrast}%</span>
            </div>
            <Slider
              value={[contrast]}
              onValueChange={([v]) => setContrast(v)}
              min={50}
              max={150}
              step={5}
              data-testid="slider-contrast"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
