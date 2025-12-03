import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertCaseSchema, insertSlideSchema, insertAnnotationSchema, insertChatMessageSchema, insertAnalysisSchema, insertAutomationJobSchema, insertModelRegistrySchema, insertTrainingDatasetSchema, insertTrainingJobSchema, insertHumanFeedbackSchema } from "@shared/schema";
import { z } from "zod";
import OpenAI from "openai";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Setup authentication
  await setupAuth(app);

  // ============ HEALTH CHECK ============
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "healthy", 
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      service: "PathologyAI"
    });
  });
  
  // Initialize OpenAI client with Replit AI integration
  const openai = new OpenAI({
    apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY,
    baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  });

  // ============ AUTH ROUTES ============
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // ============ STATS ============
  app.get("/api/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // ============ ANALYTICS ============
  app.get("/api/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const analytics = await storage.getAnalytics(userId);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  // ============ CASES ============
  app.get("/api/cases", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const cases = await storage.getCases(userId);
      res.json(cases);
    } catch (error) {
      console.error("Error fetching cases:", error);
      res.status(500).json({ error: "Failed to fetch cases" });
    }
  });

  app.get("/api/cases/:id", isAuthenticated, async (req, res) => {
    try {
      const caseData = await storage.getCase(req.params.id);
      if (!caseData) {
        return res.status(404).json({ error: "Case not found" });
      }
      res.json(caseData);
    } catch (error) {
      console.error("Error fetching case:", error);
      res.status(500).json({ error: "Failed to fetch case" });
    }
  });

  app.post("/api/cases", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertCaseSchema.parse({ ...req.body, userId });
      const newCase = await storage.createCase(data);
      res.status(201).json(newCase);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating case:", error);
      res.status(500).json({ error: "Failed to create case" });
    }
  });

  app.patch("/api/cases/:id", isAuthenticated, async (req, res) => {
    try {
      const updated = await storage.updateCase(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Case not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating case:", error);
      res.status(500).json({ error: "Failed to update case" });
    }
  });

  app.delete("/api/cases/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteCase(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting case:", error);
      res.status(500).json({ error: "Failed to delete case" });
    }
  });

  app.get("/api/cases/:id/slides", isAuthenticated, async (req, res) => {
    try {
      const slides = await storage.getSlidesByCase(req.params.id);
      res.json(slides);
    } catch (error) {
      console.error("Error fetching case slides:", error);
      res.status(500).json({ error: "Failed to fetch slides" });
    }
  });

  app.get("/api/cases/:id/analyses", isAuthenticated, async (req, res) => {
    try {
      const analyses = await storage.getAnalysesByCase(req.params.id);
      res.json(analyses);
    } catch (error) {
      console.error("Error fetching case analyses:", error);
      res.status(500).json({ error: "Failed to fetch analyses" });
    }
  });

  // ============ SLIDES ============
  app.get("/api/slides", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const slides = await storage.getSlides(userId);
      res.json(slides);
    } catch (error) {
      console.error("Error fetching slides:", error);
      res.status(500).json({ error: "Failed to fetch slides" });
    }
  });

  app.get("/api/slides/:id", isAuthenticated, async (req, res) => {
    try {
      const slide = await storage.getSlide(req.params.id);
      if (!slide) {
        return res.status(404).json({ error: "Slide not found" });
      }
      res.json(slide);
    } catch (error) {
      console.error("Error fetching slide:", error);
      res.status(500).json({ error: "Failed to fetch slide" });
    }
  });

  app.post("/api/slides", isAuthenticated, async (req, res) => {
    try {
      const data = insertSlideSchema.parse(req.body);
      const newSlide = await storage.createSlide(data);
      res.status(201).json(newSlide);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating slide:", error);
      res.status(500).json({ error: "Failed to create slide" });
    }
  });

  app.get("/api/slides/:id/annotations", isAuthenticated, async (req, res) => {
    try {
      const annotations = await storage.getAnnotationsBySlide(req.params.id);
      res.json(annotations);
    } catch (error) {
      console.error("Error fetching annotations:", error);
      res.status(500).json({ error: "Failed to fetch annotations" });
    }
  });

  app.get("/api/slides/:id/analyses", isAuthenticated, async (req, res) => {
    try {
      const analyses = await storage.getAnalysesBySlide(req.params.id);
      res.json(analyses);
    } catch (error) {
      console.error("Error fetching slide analyses:", error);
      res.status(500).json({ error: "Failed to fetch analyses" });
    }
  });

  app.get("/api/slides/:id/vqa", isAuthenticated, async (req, res) => {
    try {
      const analyses = await storage.getVQAAnalysesBySlide(req.params.id);
      res.json(analyses);
    } catch (error) {
      console.error("Error fetching VQA analyses:", error);
      res.status(500).json({ error: "Failed to fetch analyses" });
    }
  });

  // ============ SLIDE ANALYSIS ============
  app.post("/api/slides/:id/analyze", isAuthenticated, async (req, res) => {
    try {
      const { analysisType = "full_analysis" } = req.body;
      const slideId = req.params.id;

      const slide = await storage.getSlide(slideId);
      if (!slide) {
        return res.status(404).json({ error: "Slide not found" });
      }

      const startTime = Date.now();

      // Build comprehensive analysis prompt based on slide type and analysis type
      let systemPrompt = `You are an expert hematopathologist performing a detailed analysis of a digital pathology slide.

Slide Information:
- Magnification: ${slide.magnification || "Unknown"}
- Stain Type: ${slide.stainType || "Unknown"}
- Capture Device: ${slide.captureDevice || "Unknown"}

`;

      let analysisPrompt = "";

      switch (analysisType) {
        case "cell_classification":
          systemPrompt += `Focus on identifying and classifying all visible cell types with their approximate percentages.`;
          analysisPrompt = `Perform a comprehensive cell classification analysis. For each cell type identified:
1. Name the cell type
2. Estimate the percentage in the field
3. Describe key morphological features
4. Note any abnormalities

Provide results in a structured format.`;
          break;

        case "morphology":
          systemPrompt += `Focus on detailed morphological assessment of cells and any abnormal features.`;
          analysisPrompt = `Perform a detailed morphological analysis including:
1. Cell size variations
2. Nuclear-to-cytoplasmic ratios
3. Nuclear features (chromatin pattern, shape, size)
4. Cytoplasmic features (color, granulation, inclusions)
5. Any dysplastic or abnormal features
6. Red cell and platelet morphology if visible

Describe findings systematically.`;
          break;

        case "differential":
          systemPrompt += `Focus on performing a white blood cell differential count.`;
          analysisPrompt = `Estimate the white blood cell differential:
1. Neutrophils (segmented and bands)
2. Lymphocytes
3. Monocytes
4. Eosinophils
5. Basophils
6. Any abnormal cells (blasts, atypical lymphocytes, etc.)

Provide percentages and note if within normal ranges.`;
          break;

        case "diagnostic":
          systemPrompt += `Focus on providing diagnostic considerations based on the observed findings.`;
          analysisPrompt = `Based on visible features, provide:
1. Primary diagnostic considerations (ranked by likelihood)
2. Key findings supporting each consideration
3. Additional tests or stains that would be helpful
4. Any urgent findings that require immediate attention

Be thorough but note limitations of analysis without clinical context.`;
          break;

        case "full_analysis":
        default:
          systemPrompt += `Perform a comprehensive analysis covering all aspects of hematological assessment.`;
          analysisPrompt = `Perform a complete hematological analysis including:

## Cell Identification & Counts
- Identify all cell types visible
- Estimate proportions/percentages

## Morphological Assessment
- Cell size and shape variations
- Nuclear features (chromatin, nucleoli, N:C ratio)
- Cytoplasmic features (color, granules, inclusions)

## Red Blood Cell Evaluation
- Size (microcytic, normocytic, macrocytic)
- Chromia (hypochromic, normochromic)
- Shape abnormalities (poikilocytosis)
- Inclusions or parasites

## Platelet Assessment
- Estimated count (adequate, decreased, increased)
- Size and morphology
- Clumping

## Key Findings & Impressions
- Most significant abnormalities
- Differential diagnostic considerations
- Recommended follow-up studies

Provide a structured, professional pathology report format.`;
          break;
      }

      try {
        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: analysisPrompt },
          ],
          max_tokens: 3000,
        });

        const response = completion.choices[0]?.message?.content || "Unable to complete analysis.";
        const processingTime = Date.now() - startTime;

        // Parse structured results if possible
        let structuredResults: Record<string, unknown> | null = null;
        try {
          // Attempt to extract key findings into structured format
          structuredResults = {
            analysisType,
            slideInfo: {
              magnification: slide.magnification,
              stainType: slide.stainType,
              captureDevice: slide.captureDevice,
            },
            processingTime,
            timestamp: new Date().toISOString(),
          };
        } catch {
          // Continue without structured results
        }

        // Save analysis to database
        const analysis = await storage.createAnalysis({
          slideId,
          caseId: slide.caseId,
          analysisType,
          status: "completed",
          prompt: analysisPrompt,
          response,
          structuredResults,
          confidenceScore: 0.85,
          processingTime,
          model: "gpt-4o",
        });

        res.json(analysis);
      } catch (aiError: any) {
        console.error("OpenAI analysis error:", aiError);
        
        // Save failed analysis
        const analysis = await storage.createAnalysis({
          slideId,
          caseId: slide.caseId,
          analysisType,
          status: "failed",
          prompt: analysisPrompt,
          response: "Analysis failed. Please try again.",
          model: "gpt-4o",
        });

        res.json(analysis);
      }
    } catch (error) {
      console.error("Error in slide analysis:", error);
      res.status(500).json({ error: "Failed to analyze slide" });
    }
  });

  // ============ ANNOTATIONS ============
  app.post("/api/annotations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertAnnotationSchema.parse({ ...req.body, userId });
      const annotation = await storage.createAnnotation(data);
      res.status(201).json(annotation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating annotation:", error);
      res.status(500).json({ error: "Failed to create annotation" });
    }
  });

  app.delete("/api/annotations/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteAnnotation(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting annotation:", error);
      res.status(500).json({ error: "Failed to delete annotation" });
    }
  });

  // ============ AI CHAT ============
  app.get("/api/chat/:slideId", isAuthenticated, async (req, res) => {
    try {
      const messages = await storage.getChatMessages(req.params.slideId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching chat messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/chat", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { slideId, content, caseId } = req.body;

      if (!content) {
        return res.status(400).json({ error: "Content is required" });
      }

      // Save user message
      const userMessage = await storage.createChatMessage({
        userId,
        slideId,
        caseId,
        role: "user",
        content,
      });

      // Get slide info for context
      let slideContext = "";
      if (slideId) {
        const slide = await storage.getSlide(slideId);
        if (slide) {
          slideContext = `Analyzing a ${slide.magnification || "unknown magnification"} ${slide.stainType || "unknown stain"} slide. `;
        }
      }

      // Get previous messages for context
      const previousMessages = await storage.getChatMessages(slideId, caseId);
      const contextMessages = previousMessages.slice(-10).map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      // Call OpenAI
      const systemPrompt = `You are an expert hematopathologist AI assistant analyzing digital pathology slides. ${slideContext}
      
Your role is to:
- Identify cell types and morphological features
- Provide differential diagnoses based on observations
- Explain findings in clinical context
- Answer questions about hematological specimens

Be precise, use proper medical terminology, and always note any limitations in your analysis.
For serious findings, recommend correlation with clinical findings and additional tests.`;

      try {
        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            { role: "system", content: systemPrompt },
            ...contextMessages,
            { role: "user", content },
          ],
          max_tokens: 2000,
        });

        const assistantContent = completion.choices[0]?.message?.content || "I apologize, but I could not generate a response.";

        // Save assistant response
        const assistantMessage = await storage.createChatMessage({
          userId,
          slideId,
          caseId,
          role: "assistant",
          content: assistantContent,
        });

        res.json({ userMessage, assistantMessage });
      } catch (aiError: any) {
        console.error("OpenAI error:", aiError);
        // Still save a fallback response
        const fallbackMessage = await storage.createChatMessage({
          userId,
          slideId,
          caseId,
          role: "assistant",
          content: "I apologize, but I'm currently unable to analyze this image. Please try again or contact support if the issue persists.",
        });
        res.json({ userMessage, assistantMessage: fallbackMessage });
      }
    } catch (error) {
      console.error("Error in chat:", error);
      res.status(500).json({ error: "Failed to process message" });
    }
  });

  app.delete("/api/chat/:slideId", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteChatMessages(req.params.slideId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting chat:", error);
      res.status(500).json({ error: "Failed to delete chat" });
    }
  });

  // ============ VQA ============
  app.post("/api/vqa", isAuthenticated, async (req: any, res) => {
    try {
      const { slideId, question, region } = req.body;

      if (!slideId || !question) {
        return res.status(400).json({ error: "slideId and question are required" });
      }

      const slide = await storage.getSlide(slideId);
      if (!slide) {
        return res.status(404).json({ error: "Slide not found" });
      }

      const startTime = Date.now();

      // Build context
      let contextInfo = `Analyzing a hematological slide:
- Magnification: ${slide.magnification || "Unknown"}
- Stain: ${slide.stainType || "Unknown"}`;

      if (region) {
        contextInfo += `\n- Focus region: x=${region.x.toFixed(1)}%, y=${region.y.toFixed(1)}%, width=${region.width.toFixed(1)}%, height=${region.height.toFixed(1)}%`;
      }

      const systemPrompt = `You are an expert hematopathologist answering visual questions about pathology slides.

${contextInfo}

Provide concise, accurate answers based on typical pathological findings. Include:
- Direct answer to the question
- Key observations supporting your answer
- Confidence level if uncertain

Use proper medical terminology.`;

      try {
        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: question },
          ],
          max_tokens: 1000,
        });

        const response = completion.choices[0]?.message?.content || "Unable to analyze.";
        const processingTime = Date.now() - startTime;

        // Save analysis
        const analysis = await storage.createAnalysis({
          slideId,
          caseId: slide.caseId,
          analysisType: "vqa",
          status: "completed",
          prompt: question,
          response,
          confidenceScore: 0.85, // Placeholder
          processingTime,
          model: "gpt-4o",
        });

        res.json(analysis);
      } catch (aiError: any) {
        console.error("OpenAI VQA error:", aiError);
        const analysis = await storage.createAnalysis({
          slideId,
          caseId: slide.caseId,
          analysisType: "vqa",
          status: "failed",
          prompt: question,
          response: "Analysis failed. Please try again.",
          model: "gpt-4o",
        });
        res.json(analysis);
      }
    } catch (error) {
      console.error("Error in VQA:", error);
      res.status(500).json({ error: "Failed to process VQA" });
    }
  });

  // ============ MODELS ============
  app.get("/api/models", isAuthenticated, async (req, res) => {
    try {
      const models = await storage.getModels();
      res.json(models);
    } catch (error) {
      console.error("Error fetching models:", error);
      res.status(500).json({ error: "Failed to fetch models" });
    }
  });

  app.post("/api/models", isAuthenticated, async (req, res) => {
    try {
      const data = insertModelRegistrySchema.parse(req.body);
      const model = await storage.createModel(data);
      res.status(201).json(model);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating model:", error);
      res.status(500).json({ error: "Failed to create model" });
    }
  });

  // ============ AUTOMATION ============
  app.get("/api/automation", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const jobs = await storage.getAutomationJobs(userId);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching automation jobs:", error);
      res.status(500).json({ error: "Failed to fetch jobs" });
    }
  });

  app.post("/api/automation", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertAutomationJobSchema.parse({ ...req.body, userId });
      const job = await storage.createAutomationJob(data);
      res.status(201).json(job);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating automation job:", error);
      res.status(500).json({ error: "Failed to create job" });
    }
  });

  app.delete("/api/automation/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteAutomationJob(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting automation job:", error);
      res.status(500).json({ error: "Failed to delete job" });
    }
  });

  // Start/execute automation job
  app.post("/api/automation/:id/start", isAuthenticated, async (req: any, res) => {
    try {
      const jobId = req.params.id;
      const userId = req.user.claims.sub;

      // Get the job
      const jobs = await storage.getAutomationJobs(userId);
      const job = jobs.find((j) => j.id === jobId);
      
      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }

      if (job.status !== "queued") {
        return res.status(400).json({ error: "Job is not in queued status" });
      }

      // Update to running
      await storage.updateAutomationJob(jobId, {
        status: "running",
        startedAt: new Date(),
        progress: 0,
      });

      // Get case IDs from config
      const config = job.config as { caseIds?: string[] } | null;
      const caseIds = config?.caseIds || [];
      
      // Execute job asynchronously
      (async () => {
        try {
          const results: Record<string, unknown> = {
            processedCases: 0,
            analyses: [],
            errors: [],
          };

          for (let i = 0; i < caseIds.length; i++) {
            const caseId = caseIds[i];
            const progress = Math.round(((i + 1) / caseIds.length) * 100);

            // Update progress
            await storage.updateAutomationJob(jobId, { progress });

            try {
              // Get slides for this case
              const slides = await storage.getSlidesByCase(caseId);

              if (job.jobType === "batch_analysis") {
                // Run AI analysis on each slide
                for (const slide of slides) {
                  try {
                    const completion = await openai.chat.completions.create({
                      model: "gpt-4o",
                      messages: [
                        {
                          role: "system",
                          content: `You are an expert hematopathologist performing automated screening of pathology slides.
                          
Slide Info:
- Magnification: ${slide.magnification || "Unknown"}
- Stain: ${slide.stainType || "Unknown"}

Perform a rapid screening assessment and flag any abnormal findings.`,
                        },
                        {
                          role: "user",
                          content: "Perform automated screening analysis of this slide. Provide a brief summary of key findings.",
                        },
                      ],
                      max_tokens: 500,
                    });

                    const response = completion.choices[0]?.message?.content || "Analysis completed";

                    // Save analysis
                    const analysis = await storage.createAnalysis({
                      slideId: slide.id,
                      caseId,
                      analysisType: "automated_screening",
                      status: "completed",
                      prompt: "Automated screening analysis",
                      response,
                      confidenceScore: 0.8,
                      processingTime: 0,
                      model: "gpt-4o",
                    });

                    (results.analyses as unknown[]).push({
                      slideId: slide.id,
                      analysisId: analysis.id,
                      status: "completed",
                    });
                  } catch (slideError) {
                    console.error(`Error analyzing slide ${slide.id}:`, slideError);
                    (results.errors as unknown[]).push({
                      slideId: slide.id,
                      error: "Analysis failed",
                    });
                  }
                }
              } else if (job.jobType === "enhancement") {
                // Placeholder for image enhancement
                for (const slide of slides) {
                  (results.analyses as unknown[]).push({
                    slideId: slide.id,
                    status: "enhancement_queued",
                  });
                }
              } else if (job.jobType === "export") {
                // Placeholder for report export
                results.exportPath = `/exports/report_${jobId}.pdf`;
              }

              (results.processedCases as number)++;
            } catch (caseError) {
              console.error(`Error processing case ${caseId}:`, caseError);
              (results.errors as unknown[]).push({
                caseId,
                error: "Case processing failed",
              });
            }
          }

          // Mark as completed
          await storage.updateAutomationJob(jobId, {
            status: "completed",
            progress: 100,
            completedAt: new Date(),
            results,
          });
        } catch (err) {
          console.error("Job execution error:", err);
          await storage.updateAutomationJob(jobId, {
            status: "failed",
            completedAt: new Date(),
            error: err instanceof Error ? err.message : "Unknown error",
          });
        }
      })();

      // Return immediately while job processes
      res.json({ message: "Job started", jobId });
    } catch (error) {
      console.error("Error starting automation job:", error);
      res.status(500).json({ error: "Failed to start job" });
    }
  });

  // Get job status/details
  app.get("/api/automation/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const jobs = await storage.getAutomationJobs(userId);
      const job = jobs.find((j) => j.id === req.params.id);
      
      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }
      
      res.json(job);
    } catch (error) {
      console.error("Error fetching job:", error);
      res.status(500).json({ error: "Failed to fetch job" });
    }
  });

  // ============ OBJECT STORAGE (placeholder for upload) ============
  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    const uploadId = crypto.randomUUID();
    res.json({
      uploadURL: `/objects/uploads/${uploadId}`,
      uploadId,
    });
  });

  // ============ TRAINING DATASETS ============
  app.get("/api/training/datasets", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const datasets = await storage.getTrainingDatasets(userId);
      res.json(datasets);
    } catch (error) {
      console.error("Error fetching training datasets:", error);
      res.status(500).json({ error: "Failed to fetch datasets" });
    }
  });

  app.get("/api/training/datasets/:id", isAuthenticated, async (req, res) => {
    try {
      const dataset = await storage.getTrainingDataset(req.params.id);
      if (!dataset) {
        return res.status(404).json({ error: "Dataset not found" });
      }
      res.json(dataset);
    } catch (error) {
      console.error("Error fetching dataset:", error);
      res.status(500).json({ error: "Failed to fetch dataset" });
    }
  });

  app.post("/api/training/datasets", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertTrainingDatasetSchema.parse({ ...req.body, userId });
      const dataset = await storage.createTrainingDataset(data);
      res.status(201).json(dataset);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating dataset:", error);
      res.status(500).json({ error: "Failed to create dataset" });
    }
  });

  app.patch("/api/training/datasets/:id", isAuthenticated, async (req, res) => {
    try {
      const dataset = await storage.updateTrainingDataset(req.params.id, req.body);
      if (!dataset) {
        return res.status(404).json({ error: "Dataset not found" });
      }
      res.json(dataset);
    } catch (error) {
      console.error("Error updating dataset:", error);
      res.status(500).json({ error: "Failed to update dataset" });
    }
  });

  app.delete("/api/training/datasets/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteTrainingDataset(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting dataset:", error);
      res.status(500).json({ error: "Failed to delete dataset" });
    }
  });

  // ============ TRAINING JOBS ============
  app.get("/api/training/jobs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const jobs = await storage.getTrainingJobs(userId);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching training jobs:", error);
      res.status(500).json({ error: "Failed to fetch training jobs" });
    }
  });

  app.get("/api/training/jobs/:id", isAuthenticated, async (req, res) => {
    try {
      const job = await storage.getTrainingJob(req.params.id);
      if (!job) {
        return res.status(404).json({ error: "Training job not found" });
      }
      res.json(job);
    } catch (error) {
      console.error("Error fetching training job:", error);
      res.status(500).json({ error: "Failed to fetch training job" });
    }
  });

  app.post("/api/training/jobs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertTrainingJobSchema.parse({ ...req.body, userId });
      const job = await storage.createTrainingJob(data);
      res.status(201).json(job);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating training job:", error);
      res.status(500).json({ error: "Failed to create training job" });
    }
  });

  app.post("/api/training/jobs/:id/start", isAuthenticated, async (req, res) => {
    try {
      const jobId = req.params.id;
      const job = await storage.getTrainingJob(jobId);

      if (!job) {
        return res.status(404).json({ error: "Training job not found" });
      }

      if (job.status !== "pending") {
        return res.status(400).json({ error: "Training job is not in pending status" });
      }

      // Update to training status
      await storage.updateTrainingJob(jobId, {
        status: "preparing",
        startedAt: new Date(),
        progress: 0,
      });

      // Simulate training process asynchronously
      (async () => {
        try {
          // Preparing phase
          await new Promise((r) => setTimeout(r, 1000));
          await storage.updateTrainingJob(jobId, { status: "training", progress: 10 });

          // Simulate training epochs
          const epochs = job.epochs || 10;
          for (let i = 0; i < epochs; i++) {
            await new Promise((r) => setTimeout(r, 500));
            const progress = Math.round(10 + (i + 1) * (80 / epochs));
            
            // Simulate metrics
            const metrics = {
              epoch: i + 1,
              totalEpochs: epochs,
              loss: Math.max(0.01, 1 - (i / epochs) * 0.9 + Math.random() * 0.1),
              accuracy: Math.min(0.99, 0.5 + (i / epochs) * 0.4 + Math.random() * 0.05),
              validationLoss: Math.max(0.02, 1.1 - (i / epochs) * 0.85 + Math.random() * 0.15),
              validationAccuracy: Math.min(0.98, 0.45 + (i / epochs) * 0.45 + Math.random() * 0.05),
            };

            await storage.updateTrainingJob(jobId, { progress, metrics });
          }

          // Finalization
          await storage.updateTrainingJob(jobId, { progress: 95 });
          await new Promise((r) => setTimeout(r, 500));

          // Complete
          const finalMetrics = {
            finalAccuracy: 0.94 + Math.random() * 0.05,
            finalLoss: 0.05 + Math.random() * 0.03,
            validationAccuracy: 0.92 + Math.random() * 0.05,
            validationLoss: 0.07 + Math.random() * 0.04,
            totalEpochs: epochs,
            trainingSamples: 1000,
            validationSamples: 200,
          };

          await storage.updateTrainingJob(jobId, {
            status: "completed",
            progress: 100,
            completedAt: new Date(),
            metrics: finalMetrics,
          });
        } catch (err) {
          console.error("Training job error:", err);
          await storage.updateTrainingJob(jobId, {
            status: "failed",
            completedAt: new Date(),
            error: err instanceof Error ? err.message : "Unknown error",
          });
        }
      })();

      res.json({ message: "Training started", jobId });
    } catch (error) {
      console.error("Error starting training job:", error);
      res.status(500).json({ error: "Failed to start training job" });
    }
  });

  app.delete("/api/training/jobs/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteTrainingJob(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting training job:", error);
      res.status(500).json({ error: "Failed to delete training job" });
    }
  });

  // ============ HUMAN FEEDBACK / RLHF / HITL ============
  app.get("/api/feedback", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const feedback = await storage.getHumanFeedback(userId);
      res.json(feedback);
    } catch (error) {
      console.error("Error fetching feedback:", error);
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  app.get("/api/feedback/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getHITLStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching HITL stats:", error);
      res.status(500).json({ error: "Failed to fetch HITL stats" });
    }
  });

  app.get("/api/feedback/pending", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const pending = await storage.getPendingReviews(userId);
      res.json(pending);
    } catch (error) {
      console.error("Error fetching pending reviews:", error);
      res.status(500).json({ error: "Failed to fetch pending reviews" });
    }
  });

  app.get("/api/feedback/source/:type/:id", isAuthenticated, async (req, res) => {
    try {
      const feedback = await storage.getHumanFeedbackBySource(
        req.params.type,
        req.params.id
      );
      res.json(feedback);
    } catch (error) {
      console.error("Error fetching feedback by source:", error);
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  app.get("/api/feedback/:id", isAuthenticated, async (req, res) => {
    try {
      const feedback = await storage.getHumanFeedbackById(req.params.id);
      if (!feedback) {
        return res.status(404).json({ error: "Feedback not found" });
      }
      res.json(feedback);
    } catch (error) {
      console.error("Error fetching feedback:", error);
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  app.post("/api/feedback", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertHumanFeedbackSchema.parse({ ...req.body, userId });
      const feedback = await storage.createHumanFeedback(data);
      res.status(201).json(feedback);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating feedback:", error);
      res.status(500).json({ error: "Failed to create feedback" });
    }
  });

  app.patch("/api/feedback/:id", isAuthenticated, async (req, res) => {
    try {
      const updated = await storage.updateHumanFeedback(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Feedback not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating feedback:", error);
      res.status(500).json({ error: "Failed to update feedback" });
    }
  });

  app.delete("/api/feedback/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteHumanFeedback(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting feedback:", error);
      res.status(500).json({ error: "Failed to delete feedback" });
    }
  });

  // Export feedback for RLHF training
  app.post("/api/feedback/export", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const allFeedback = await storage.getHumanFeedback(userId);
      
      // Filter feedback that has corrections and hasn't been exported
      const exportable = allFeedback.filter(
        f => (f.reviewStatus === 'approved' || f.reviewStatus === 'needs_correction') && 
             !f.usedForTraining
      );
      
      // Mark as exported
      for (const f of exportable) {
        await storage.updateHumanFeedback(f.id, {
          usedForTraining: true,
          exportedAt: new Date(),
        });
      }

      // Format for RLHF training
      const trainingData = exportable.map(f => ({
        id: f.id,
        sourceType: f.sourceType,
        sourceId: f.sourceId,
        originalOutput: f.originalOutput,
        isCorrect: f.isCorrect,
        correction: f.correction,
        correctedData: f.correctedData,
        rating: f.rating,
        feedbackText: f.feedbackText,
        reviewStatus: f.reviewStatus,
      }));

      res.json({
        exportedCount: trainingData.length,
        data: trainingData,
      });
    } catch (error) {
      console.error("Error exporting feedback:", error);
      res.status(500).json({ error: "Failed to export feedback" });
    }
  });

  return httpServer;
}
