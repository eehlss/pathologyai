import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Upload,
  Image,
  Brain,
  FileText,
  Clock,
  CheckCircle2,
  Loader2,
  FolderOpen,
  MessageSquare,
  Edit,
  Trash2,
} from "lucide-react";
import type { Case, Slide, Analysis } from "@shared/schema";
import { SPECIMEN_TYPES, STAIN_TYPES, MAGNIFICATION_OPTIONS } from "@shared/schema";

function CaseStatusBadge({ status }: { status: string }) {
  const config: Record<string, { variant: "default" | "secondary" | "outline"; icon: React.ElementType; label: string }> = {
    pending: { variant: "secondary", icon: Clock, label: "Pending" },
    in_progress: { variant: "outline", icon: Loader2, label: "In Progress" },
    completed: { variant: "default", icon: CheckCircle2, label: "Completed" },
    reviewed: { variant: "default", icon: CheckCircle2, label: "Reviewed" },
  };

  const { variant, icon: Icon, label } = config[status] || config.pending;

  return (
    <Badge variant={variant} className="gap-1">
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  );
}

function SlideCard({ slide }: { slide: Slide }) {
  return (
    <Link href={`/viewer/${slide.id}`}>
      <div
        className="group relative aspect-video cursor-pointer overflow-hidden rounded-lg border bg-muted hover-elevate"
        data-testid={`slide-card-${slide.id}`}
      >
        {slide.thumbnailPath ? (
          <img
            src={slide.thumbnailPath}
            alt={slide.originalFilename}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Image className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3">
          <p className="text-xs font-medium text-white truncate">{slide.originalFilename}</p>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="secondary" className="text-xs">
              {slide.magnification || "?"}
            </Badge>
            <Badge variant="outline" className="text-xs border-white/30 text-white">
              {STAIN_TYPES.find((s) => s.value === slide.stainType)?.label || slide.stainType || "Unknown"}
            </Badge>
          </div>
        </div>
        {slide.isEnhanced && (
          <Badge className="absolute right-2 top-2" variant="secondary">
            Enhanced
          </Badge>
        )}
      </div>
    </Link>
  );
}

function AnalysisItem({ analysis }: { analysis: Analysis }) {
  return (
    <div className="rounded-lg border p-4 space-y-2" data-testid={`analysis-item-${analysis.id}`}>
      <div className="flex items-center justify-between">
        <Badge variant="outline">{analysis.analysisType}</Badge>
        <span className="text-xs text-muted-foreground">
          {analysis.createdAt ? new Date(analysis.createdAt).toLocaleString() : ""}
        </span>
      </div>
      {analysis.prompt && (
        <p className="text-sm font-medium">{analysis.prompt}</p>
      )}
      {analysis.response && (
        <p className="text-sm text-muted-foreground line-clamp-3">{analysis.response}</p>
      )}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Brain className="h-3 w-3" />
          {analysis.model}
        </span>
        {analysis.confidenceScore && (
          <Badge variant="secondary" className="text-xs">
            {(analysis.confidenceScore * 100).toFixed(0)}% confident
          </Badge>
        )}
      </div>
    </div>
  );
}

export default function CaseDetail() {
  const [, params] = useRoute("/cases/:id");
  const caseId = params?.id;

  const { data: caseData, isLoading: caseLoading } = useQuery<Case>({
    queryKey: ["/api/cases", caseId],
    enabled: !!caseId,
  });

  const { data: slides, isLoading: slidesLoading } = useQuery<Slide[]>({
    queryKey: ["/api/cases", caseId, "slides"],
    enabled: !!caseId,
  });

  const { data: analyses, isLoading: analysesLoading } = useQuery<Analysis[]>({
    queryKey: ["/api/cases", caseId, "analyses"],
    enabled: !!caseId,
  });

  if (caseLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Skeleton className="h-64" />
          </div>
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <FolderOpen className="h-16 w-16 text-muted-foreground" />
        <p className="text-muted-foreground">Case not found</p>
        <Link href="/cases">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Cases
          </Button>
        </Link>
      </div>
    );
  }

  const specimenLabel = SPECIMEN_TYPES.find((t) => t.value === caseData.specimenType)?.label || caseData.specimenType;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/cases">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold" data-testid="text-case-title">
                {caseData.patientName || caseData.accessionNumber || "Case Details"}
              </h1>
              <CaseStatusBadge status={caseData.status || "pending"} />
            </div>
            <p className="text-muted-foreground">{specimenLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/upload?caseId=${caseId}`}>
            <Button variant="outline" data-testid="button-add-slides">
              <Upload className="mr-2 h-4 w-4" />
              Add Slides
            </Button>
          </Link>
          <Link href={`/chat?caseId=${caseId}`}>
            <Button data-testid="button-ai-analyze">
              <Brain className="mr-2 h-4 w-4" />
              AI Analysis
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="slides">
            <TabsList>
              <TabsTrigger value="slides" className="gap-2">
                <Image className="h-4 w-4" />
                Slides ({slides?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="analyses" className="gap-2">
                <Brain className="h-4 w-4" />
                Analyses ({analyses?.length || 0})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="slides" className="mt-6">
              {slidesLoading ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} className="aspect-video" />
                  ))}
                </div>
              ) : slides && slides.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {slides.map((slide) => (
                    <SlideCard key={slide.id} slide={slide} />
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <Image className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-2">No Slides Yet</h3>
                    <p className="text-sm text-muted-foreground text-center mb-4">
                      Upload microscope images to begin analysis
                    </p>
                    <Link href={`/upload?caseId=${caseId}`}>
                      <Button>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload Slides
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="analyses" className="mt-6">
              {analysesLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-32" />
                  ))}
                </div>
              ) : analyses && analyses.length > 0 ? (
                <ScrollArea className="h-[500px] pr-4">
                  <div className="space-y-4">
                    {analyses.map((analysis) => (
                      <AnalysisItem key={analysis.id} analysis={analysis} />
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <Brain className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-2">No Analyses Yet</h3>
                    <p className="text-sm text-muted-foreground text-center mb-4">
                      Start an AI consultation to analyze this case
                    </p>
                    <Link href={`/chat?caseId=${caseId}`}>
                      <Button>
                        <MessageSquare className="mr-2 h-4 w-4" />
                        Start AI Chat
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Case Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Patient ID</p>
                <p className="font-medium">{caseData.patientId || "—"}</p>
              </div>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Accession Number</p>
                <p className="font-mono">{caseData.accessionNumber || "—"}</p>
              </div>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Specimen Type</p>
                <Badge variant="secondary">{specimenLabel}</Badge>
              </div>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Priority</p>
                <Badge
                  variant={
                    caseData.priority === "stat"
                      ? "destructive"
                      : caseData.priority === "urgent"
                      ? "default"
                      : "secondary"
                  }
                >
                  {(caseData.priority || "normal").toUpperCase()}
                </Badge>
              </div>
              <Separator />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Created</p>
                <p className="text-sm">
                  {caseData.createdAt ? new Date(caseData.createdAt).toLocaleString() : "—"}
                </p>
              </div>
            </CardContent>
          </Card>

          {caseData.clinicalHistory && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Clinical History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {caseData.clinicalHistory}
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link href={`/chat?caseId=${caseId}`} className="block">
                <Button variant="outline" className="w-full justify-start">
                  <MessageSquare className="mr-2 h-4 w-4" />
                  AI Consultation
                </Button>
              </Link>
              {slides && slides.length > 0 && (
                <Link href={`/viewer/${slides[0].id}`} className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Image className="mr-2 h-4 w-4" />
                    View First Slide
                  </Button>
                </Link>
              )}
              <Button variant="outline" className="w-full justify-start" disabled>
                <FileText className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
