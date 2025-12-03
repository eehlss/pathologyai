import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Microscope,
  Brain,
  ImagePlus,
  MessageSquare,
  Sparkles,
  Zap,
  Shield,
  LineChart,
  Layers,
  Cpu,
} from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <Microscope className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">PathologyAI</h1>
              <p className="text-xs text-muted-foreground">Digital Pathology Platform</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <a href="/api/login">
              <Button data-testid="button-login">Sign In</Button>
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="py-20 md:py-32">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-4xl text-center">
              <Badge variant="secondary" className="mb-6">
                <Sparkles className="mr-1 h-3 w-3" />
                State-of-the-Art AI Technology
              </Badge>
              <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
                Advanced Digital Pathology
                <span className="block text-primary">for Hematological Analysis</span>
              </h1>
              <p className="mx-auto mb-10 max-w-2xl text-lg text-muted-foreground">
                Professional-grade platform for blood films, bone marrow cytology, and lymph node histology analysis.
                Powered by multimodal AI with visual reasoning, VQA, and intelligent image enhancement.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <a href="/api/login">
                  <Button size="lg" data-testid="button-get-started">
                    Get Started
                    <Zap className="ml-2 h-4 w-4" />
                  </Button>
                </a>
                <Button variant="outline" size="lg" data-testid="button-learn-more">
                  Learn More
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y bg-muted/30 py-16">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">100x</div>
                <div className="text-sm text-muted-foreground">Oil Immersion Support</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">WSI</div>
                <div className="text-sm text-muted-foreground">Whole Slide Images</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">AI</div>
                <div className="text-sm text-muted-foreground">Multimodal Analysis</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">HD</div>
                <div className="text-sm text-muted-foreground">Super Resolution</div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="mb-16 text-center">
              <h2 className="mb-4 text-3xl font-bold">Platform Capabilities</h2>
              <p className="mx-auto max-w-2xl text-muted-foreground">
                Comprehensive tools designed specifically for hematopathology workflows
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card className="hover-elevate">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Brain className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Multimodal AI Chat</CardTitle>
                  <CardDescription>
                    Interactive AI consultation for pathology analysis with image context
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Cell morphology analysis
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Diagnostic suggestions
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Reference comparisons
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <MessageSquare className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Visual Question Answering</CardTitle>
                  <CardDescription>
                    Ask questions about specific regions and get AI-powered answers
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Region-of-interest queries
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Cell identification
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Quantitative analysis
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <ImagePlus className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Image Enhancement</CardTitle>
                  <CardDescription>
                    AI-powered super-resolution for mobile phone captures
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Resolution upscaling
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Noise reduction
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Color correction
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Layers className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>Whole Slide Imaging</CardTitle>
                  <CardDescription>
                    Support for high-resolution WSI at multiple magnifications
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      20x, 40x, 100x oil support
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Deep zoom navigation
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Annotation tools
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Cpu className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>ViT Model Integration</CardTitle>
                  <CardDescription>
                    Vision Transformer models for advanced cell classification
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Custom model fine-tuning
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Transfer learning
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Batch processing
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="hover-elevate">
                <CardHeader>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <LineChart className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>OCR & Automation</CardTitle>
                  <CardDescription>
                    Automated text extraction and workflow processing
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Slide label reading
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Batch analysis jobs
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Agent workflows
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="border-t bg-muted/30 py-20">
          <div className="container mx-auto px-4">
            <div className="mb-16 text-center">
              <h2 className="mb-4 text-3xl font-bold">Supported Specimen Types</h2>
              <p className="mx-auto max-w-2xl text-muted-foreground">
                Purpose-built for hematological pathology workflows
              </p>
            </div>

            <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-2">
              <div className="flex items-center gap-4 rounded-lg border bg-card p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
                  <div className="h-6 w-6 rounded-full bg-red-500" />
                </div>
                <div>
                  <h3 className="font-medium">Peripheral Blood Films</h3>
                  <p className="text-sm text-muted-foreground">Complete blood count morphology</p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-lg border bg-card p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-500/10">
                  <div className="h-6 w-6 rounded-full bg-purple-500" />
                </div>
                <div>
                  <h3 className="font-medium">Bone Marrow Cytology</h3>
                  <p className="text-sm text-muted-foreground">Aspirate smear analysis</p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-lg border bg-card p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10">
                  <div className="h-6 w-6 rounded-full bg-blue-500" />
                </div>
                <div>
                  <h3 className="font-medium">Bone Marrow Histology</h3>
                  <p className="text-sm text-muted-foreground">Trephine biopsy sections</p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-lg border bg-card p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
                  <div className="h-6 w-6 rounded-full bg-green-500" />
                </div>
                <div>
                  <h3 className="font-medium">Lymph Node Histology</h3>
                  <p className="text-sm text-muted-foreground">Lymphoma classification</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="mx-auto max-w-4xl rounded-2xl bg-primary p-8 text-center text-primary-foreground md:p-12">
              <Shield className="mx-auto mb-4 h-12 w-12" />
              <h2 className="mb-4 text-2xl font-bold md:text-3xl">
                Ready to Transform Your Workflow?
              </h2>
              <p className="mx-auto mb-8 max-w-xl opacity-90">
                Join pathologists worldwide using AI-powered analysis to improve diagnostic accuracy and efficiency.
              </p>
              <a href="/api/login">
                <Button
                  size="lg"
                  variant="secondary"
                  data-testid="button-start-free"
                >
                  Start Free Today
                </Button>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex items-center gap-2">
              <Microscope className="h-5 w-5 text-primary" />
              <span className="font-medium">PathologyAI</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Advanced digital pathology platform for hematological analysis
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
