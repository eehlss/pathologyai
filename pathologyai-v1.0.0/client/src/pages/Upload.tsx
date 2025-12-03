import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useSearch, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Upload as UploadIcon,
  FileImage,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  ImagePlus,
  Microscope,
  ArrowRight,
} from "lucide-react";
import type { Case } from "@shared/schema";
import { MAGNIFICATION_OPTIONS, STAIN_TYPES } from "@shared/schema";

interface UploadFile {
  id: string;
  file: File;
  preview: string;
  status: "pending" | "uploading" | "processing" | "complete" | "error";
  progress: number;
  error?: string;
  slideId?: string;
  magnification?: string;
  stainType?: string;
  enhance?: boolean;
}

export default function Upload() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const preselectedCaseId = params.get("caseId");
  
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(preselectedCaseId || "");
  const [globalEnhance, setGlobalEnhance] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();

  const { data: cases } = useQuery<Case[]>({
    queryKey: ["/api/cases"],
  });

  const getUploadUrlMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/objects/upload");
      return res.json();
    },
  });

  const createSlideMutation = useMutation({
    mutationFn: async (data: {
      caseId: string;
      filename: string;
      originalFilename: string;
      objectPath: string;
      mimeType: string;
      fileSize: number;
      magnification?: string;
      stainType?: string;
      enhance?: boolean;
    }) => {
      const res = await apiRequest("POST", "/api/slides", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/slides"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cases"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
  });

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFiles = useCallback((fileList: FileList) => {
    const newFiles: UploadFile[] = Array.from(fileList)
      .filter((file) => file.type.startsWith("image/"))
      .map((file) => ({
        id: crypto.randomUUID(),
        file,
        preview: URL.createObjectURL(file),
        status: "pending" as const,
        progress: 0,
        enhance: globalEnhance,
      }));

    if (newFiles.length === 0) {
      toast({
        title: "Invalid files",
        description: "Please upload image files only.",
        variant: "destructive",
      });
      return;
    }

    setFiles((prev) => [...prev, ...newFiles]);
  }, [globalEnhance, toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    processFiles(e.dataTransfer.files);
  }, [processFiles]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  }, [processFiles]);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  const updateFile = useCallback((id: string, updates: Partial<UploadFile>) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
    );
  }, []);

  const uploadFile = async (uploadFile: UploadFile) => {
    if (!selectedCaseId) {
      toast({
        title: "No case selected",
        description: "Please select a case before uploading.",
        variant: "destructive",
      });
      return;
    }

    try {
      updateFile(uploadFile.id, { status: "uploading", progress: 10 });

      const { uploadURL } = await getUploadUrlMutation.mutateAsync();
      updateFile(uploadFile.id, { progress: 30 });

      const uploadResponse = await fetch(uploadURL, {
        method: "PUT",
        body: uploadFile.file,
        headers: {
          "Content-Type": uploadFile.file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error("Upload failed");
      }

      updateFile(uploadFile.id, { status: "processing", progress: 70 });

      const slide = await createSlideMutation.mutateAsync({
        caseId: selectedCaseId,
        filename: crypto.randomUUID(),
        originalFilename: uploadFile.file.name,
        objectPath: new URL(uploadURL).pathname,
        mimeType: uploadFile.file.type,
        fileSize: uploadFile.file.size,
        magnification: uploadFile.magnification,
        stainType: uploadFile.stainType,
        enhance: uploadFile.enhance,
      });

      updateFile(uploadFile.id, {
        status: "complete",
        progress: 100,
        slideId: slide.id,
      });

      toast({
        title: "Upload complete",
        description: `${uploadFile.file.name} has been uploaded successfully.`,
      });
    } catch (error) {
      updateFile(uploadFile.id, {
        status: "error",
        error: error instanceof Error ? error.message : "Upload failed",
      });
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    }
  };

  const uploadAll = async () => {
    const pendingFiles = files.filter((f) => f.status === "pending");
    for (const file of pendingFiles) {
      await uploadFile(file);
    }
  };

  const pendingCount = files.filter((f) => f.status === "pending").length;
  const completedCount = files.filter((f) => f.status === "complete").length;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-upload-title">Upload Slides</h1>
        <p className="text-muted-foreground">
          Upload microscope images for analysis. Supports high-resolution WSI at 20x, 40x, and 100x oil immersion.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Case</CardTitle>
              <CardDescription>
                Choose an existing case or create a new one
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <Select value={selectedCaseId} onValueChange={setSelectedCaseId}>
                  <SelectTrigger className="flex-1" data-testid="select-case">
                    <SelectValue placeholder="Select a case..." />
                  </SelectTrigger>
                  <SelectContent>
                    {cases?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.patientName || c.accessionNumber || c.id} - {c.specimenType?.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Link href="/cases">
                  <Button variant="outline" data-testid="button-new-case">
                    New Case
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upload Images</CardTitle>
              <CardDescription>
                Drag and drop or click to select microscope images
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className={`
                  relative border-2 border-dashed rounded-lg p-8 text-center transition-colors
                  ${isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"}
                  ${!selectedCaseId ? "opacity-50 pointer-events-none" : "cursor-pointer"}
                `}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => document.getElementById("file-input")?.click()}
                data-testid="dropzone"
              >
                <input
                  id="file-input"
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleFileSelect}
                  disabled={!selectedCaseId}
                />
                <div className="flex flex-col items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                    <UploadIcon className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-lg font-medium">
                      {isDragging ? "Drop files here" : "Drag & drop images here"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      or click to browse. Supports PNG, JPEG, TIFF
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {MAGNIFICATION_OPTIONS.map((opt) => (
                      <Badge key={opt.value} variant="secondary">
                        {opt.label}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {files.length > 0 && (
                <div className="mt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">
                      {files.length} file{files.length !== 1 ? "s" : ""} selected
                    </p>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Switch
                          id="enhance-all"
                          checked={globalEnhance}
                          onCheckedChange={(checked) => {
                            setGlobalEnhance(checked);
                            setFiles((prev) =>
                              prev.map((f) =>
                                f.status === "pending" ? { ...f, enhance: checked } : f
                              )
                            );
                          }}
                        />
                        <Label htmlFor="enhance-all" className="text-sm">
                          <Sparkles className="inline h-3 w-3 mr-1" />
                          Enhance all
                        </Label>
                      </div>
                      {pendingCount > 0 && (
                        <Button onClick={uploadAll} data-testid="button-upload-all">
                          Upload All ({pendingCount})
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {files.map((file) => (
                      <div
                        key={file.id}
                        className="relative rounded-lg border bg-card overflow-hidden"
                        data-testid={`upload-item-${file.id}`}
                      >
                        <div className="aspect-video relative">
                          <img
                            src={file.preview}
                            alt={file.file.name}
                            className="h-full w-full object-cover"
                          />
                          {file.status === "pending" && (
                            <button
                              onClick={() => removeFile(file.id)}
                              className="absolute right-2 top-2 rounded-full bg-black/50 p-1 text-white hover:bg-black/70"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                          {file.status === "complete" && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                              <CheckCircle2 className="h-12 w-12 text-green-500" />
                            </div>
                          )}
                          {file.status === "error" && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                              <AlertCircle className="h-12 w-12 text-red-500" />
                            </div>
                          )}
                          {(file.status === "uploading" || file.status === "processing") && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                              <Loader2 className="h-12 w-12 text-white animate-spin" />
                            </div>
                          )}
                        </div>
                        <div className="p-3 space-y-3">
                          <p className="text-sm font-medium truncate">{file.file.name}</p>
                          
                          {file.status === "pending" && (
                            <div className="grid grid-cols-2 gap-2">
                              <Select
                                value={file.magnification || ""}
                                onValueChange={(v) => updateFile(file.id, { magnification: v })}
                              >
                                <SelectTrigger className="h-8 text-xs">
                                  <SelectValue placeholder="Magnification" />
                                </SelectTrigger>
                                <SelectContent>
                                  {MAGNIFICATION_OPTIONS.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <Select
                                value={file.stainType || ""}
                                onValueChange={(v) => updateFile(file.id, { stainType: v })}
                              >
                                <SelectTrigger className="h-8 text-xs">
                                  <SelectValue placeholder="Stain" />
                                </SelectTrigger>
                                <SelectContent>
                                  {STAIN_TYPES.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}

                          {(file.status === "uploading" || file.status === "processing") && (
                            <Progress value={file.progress} className="h-1.5" />
                          )}

                          {file.status === "complete" && file.slideId && (
                            <Link href={`/viewer/${file.slideId}`}>
                              <Button variant="outline" size="sm" className="w-full">
                                View Slide
                                <ArrowRight className="ml-2 h-3 w-3" />
                              </Button>
                            </Link>
                          )}

                          {file.status === "error" && (
                            <p className="text-xs text-destructive">{file.error}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                AI Enhancement
              </CardTitle>
              <CardDescription>
                Improve image quality for better analysis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <ImagePlus className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Super Resolution</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  AI-powered upscaling for mobile phone captures
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Microscope className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Color Correction</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Automatic white balance and stain normalization
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upload Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  Use consistent lighting conditions
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  Ensure proper focus before capture
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  Select correct magnification level
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5" />
                  Specify stain type for AI accuracy
                </li>
              </ul>
            </CardContent>
          </Card>

          {completedCount > 0 && (
            <Card className="border-green-500/50 bg-green-50 dark:bg-green-950/20">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-8 w-8 text-green-500" />
                  <div>
                    <p className="font-medium">
                      {completedCount} slide{completedCount !== 1 ? "s" : ""} uploaded
                    </p>
                    <Link href={`/cases/${selectedCaseId}`}>
                      <Button variant="link" className="h-auto p-0 text-sm">
                        View case
                        <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
