import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  FolderOpen,
  Image,
  Brain,
  Clock,
  TrendingUp,
  Upload,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileImage,
} from "lucide-react";
import type { Case, Slide } from "@shared/schema";

interface DashboardStats {
  totalCases: number;
  totalSlides: number;
  totalAnalyses: number;
  pendingCases: number;
  completedToday: number;
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
  trend?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">
          {description}
          {trend && <span className="text-primary ml-1">{trend}</span>}
        </p>
      </CardContent>
    </Card>
  );
}

function CaseStatusBadge({ status }: { status: string }) {
  const variants: Record<string, { variant: "default" | "secondary" | "outline"; icon: React.ElementType }> = {
    pending: { variant: "secondary", icon: Clock },
    in_progress: { variant: "outline", icon: Loader2 },
    completed: { variant: "default", icon: CheckCircle2 },
    reviewed: { variant: "default", icon: CheckCircle2 },
  };

  const config = variants[status] || variants.pending;
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className="gap-1">
      <Icon className="h-3 w-3" />
      {status.replace("_", " ")}
    </Badge>
  );
}

function RecentCaseItem({ caseData }: { caseData: Case }) {
  return (
    <Link href={`/cases/${caseData.id}`}>
      <div className="flex items-center gap-4 rounded-lg border p-4 hover-elevate cursor-pointer" data-testid={`case-item-${caseData.id}`}>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
          <FolderOpen className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-medium truncate">
              {caseData.patientName || caseData.accessionNumber || "Unnamed Case"}
            </p>
            <CaseStatusBadge status={caseData.status || "pending"} />
          </div>
          <p className="text-sm text-muted-foreground">
            {caseData.specimenType?.replace("_", " ")} - {new Date(caseData.createdAt!).toLocaleDateString()}
          </p>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </Link>
  );
}

function RecentSlideItem({ slide }: { slide: Slide }) {
  return (
    <Link href={`/viewer/${slide.id}`}>
      <div className="group relative aspect-video cursor-pointer overflow-hidden rounded-lg border bg-muted hover-elevate" data-testid={`slide-item-${slide.id}`}>
        {slide.thumbnailPath ? (
          <img
            src={slide.thumbnailPath}
            alt={slide.originalFilename}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <FileImage className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3">
          <p className="text-xs font-medium text-white truncate">{slide.originalFilename}</p>
          <p className="text-xs text-white/70">{slide.magnification || "Unknown"}</p>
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

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/stats"],
  });

  const { data: allCases, isLoading: casesLoading } = useQuery<Case[]>({
    queryKey: ["/api/cases"],
  });

  const { data: allSlides, isLoading: slidesLoading } = useQuery<Slide[]>({
    queryKey: ["/api/slides"],
  });

  // Slice to get recent items for dashboard display
  const recentCases = allCases?.slice(0, 5);
  const recentSlides = allSlides?.slice(0, 6);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your pathology analysis workflow
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statsLoading ? (
          <>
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
          </>
        ) : (
          <>
            <StatCard
              title="Total Cases"
              value={stats?.totalCases ?? 0}
              description="Active cases"
              icon={FolderOpen}
            />
            <StatCard
              title="Slides Uploaded"
              value={stats?.totalSlides ?? 0}
              description="Images in system"
              icon={Image}
            />
            <StatCard
              title="AI Analyses"
              value={stats?.totalAnalyses ?? 0}
              description="Completed analyses"
              icon={Brain}
            />
            <StatCard
              title="Pending Review"
              value={stats?.pendingCases ?? 0}
              description="Awaiting review"
              icon={AlertCircle}
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Cases</CardTitle>
              <CardDescription>Your latest pathology cases</CardDescription>
            </div>
            <Link href="/cases">
              <Button variant="outline" size="sm" data-testid="button-view-all-cases">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {casesLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4 rounded-lg border p-4">
                    <Skeleton className="h-10 w-10 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentCases && recentCases.length > 0 ? (
              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-3">
                  {recentCases.map((caseData) => (
                    <RecentCaseItem key={caseData.id} caseData={caseData} />
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <FolderOpen className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No cases yet</p>
                <Link href="/upload">
                  <Button data-testid="button-create-first-case">
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Your First Slide
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Slides</CardTitle>
              <CardDescription>Latest uploaded images</CardDescription>
            </div>
            <Link href="/viewer">
              <Button variant="outline" size="sm" data-testid="button-view-all-slides">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {slidesLoading ? (
              <div className="grid grid-cols-2 gap-3">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="aspect-video rounded-lg" />
                ))}
              </div>
            ) : recentSlides && recentSlides.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {recentSlides.slice(0, 6).map((slide) => (
                  <RecentSlideItem key={slide.id} slide={slide} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Image className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No slides uploaded</p>
                <Link href="/upload">
                  <Button variant="outline" data-testid="button-upload-slides">
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Slides
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks and shortcuts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <Link href="/upload">
              <div className="flex items-center gap-4 rounded-lg border p-4 hover-elevate cursor-pointer" data-testid="action-upload">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Upload className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Upload Images</p>
                  <p className="text-sm text-muted-foreground">Add new slides for analysis</p>
                </div>
              </div>
            </Link>
            <Link href="/chat">
              <div className="flex items-center gap-4 rounded-lg border p-4 hover-elevate cursor-pointer" data-testid="action-ai-chat">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Brain className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">AI Consultation</p>
                  <p className="text-sm text-muted-foreground">Get AI-powered analysis</p>
                </div>
              </div>
            </Link>
            <Link href="/automation">
              <div className="flex items-center gap-4 rounded-lg border p-4 hover-elevate cursor-pointer" data-testid="action-automation">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Batch Processing</p>
                  <p className="text-sm text-muted-foreground">Automate analysis workflows</p>
                </div>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
