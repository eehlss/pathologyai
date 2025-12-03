import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
  integer,
  boolean,
  real,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("pathologist"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Cases - patient cases containing multiple slides
export const cases = pgTable("cases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  patientId: varchar("patient_id"),
  patientName: varchar("patient_name"),
  accessionNumber: varchar("accession_number"),
  specimenType: varchar("specimen_type").notNull(), // blood_film, bone_marrow_cytology, bone_marrow_histology, lymph_node_histology
  clinicalHistory: text("clinical_history"),
  status: varchar("status").default("pending"), // pending, in_progress, completed, reviewed
  priority: varchar("priority").default("normal"), // normal, urgent, stat
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const casesRelations = relations(cases, ({ one, many }) => ({
  user: one(users, {
    fields: [cases.userId],
    references: [users.id],
  }),
  slides: many(slides),
  analyses: many(analyses),
}));

export const insertCaseSchema = createInsertSchema(cases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertCase = z.infer<typeof insertCaseSchema>;
export type Case = typeof cases.$inferSelect;

// Slides - individual microscope images
export const slides = pgTable("slides", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").notNull().references(() => cases.id),
  filename: varchar("filename").notNull(),
  originalFilename: varchar("original_filename").notNull(),
  objectPath: varchar("object_path").notNull(),
  thumbnailPath: varchar("thumbnail_path"),
  enhancedPath: varchar("enhanced_path"),
  mimeType: varchar("mime_type").notNull(),
  fileSize: integer("file_size").notNull(),
  width: integer("width"),
  height: integer("height"),
  magnification: varchar("magnification"), // 20x, 40x, 100x_oil
  stainType: varchar("stain_type"), // giemsa, wright, h_and_e, etc
  captureDevice: varchar("capture_device"), // microscope_camera, mobile_phone, scanner
  isEnhanced: boolean("is_enhanced").default(false),
  qualityScore: real("quality_score"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const slidesRelations = relations(slides, ({ one, many }) => ({
  case: one(cases, {
    fields: [slides.caseId],
    references: [cases.id],
  }),
  annotations: many(annotations),
  analyses: many(analyses),
}));

export const insertSlideSchema = createInsertSchema(slides).omit({
  id: true,
  createdAt: true,
});
export type InsertSlide = z.infer<typeof insertSlideSchema>;
export type Slide = typeof slides.$inferSelect;

// Analyses - AI analysis results
export const analyses = pgTable("analyses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slideId: varchar("slide_id").notNull().references(() => slides.id),
  caseId: varchar("case_id").notNull().references(() => cases.id),
  analysisType: varchar("analysis_type").notNull(), // vqa, cell_classification, morphology, ocr, full_analysis
  status: varchar("status").default("pending"), // pending, processing, completed, failed
  prompt: text("prompt"),
  response: text("response"),
  structuredResults: jsonb("structured_results"),
  confidenceScore: real("confidence_score"),
  processingTime: integer("processing_time"),
  model: varchar("model").default("gpt-4o"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const analysesRelations = relations(analyses, ({ one }) => ({
  slide: one(slides, {
    fields: [analyses.slideId],
    references: [slides.id],
  }),
  case: one(cases, {
    fields: [analyses.caseId],
    references: [cases.id],
  }),
}));

export const insertAnalysisSchema = createInsertSchema(analyses).omit({
  id: true,
  createdAt: true,
});
export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type Analysis = typeof analyses.$inferSelect;

// Annotations - user-drawn annotations on slides
export const annotations = pgTable("annotations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slideId: varchar("slide_id").notNull().references(() => slides.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  annotationType: varchar("annotation_type").notNull(), // marker, rectangle, circle, freehand, arrow, text
  label: varchar("label"),
  color: varchar("color").default("#ff0000"),
  coordinates: jsonb("coordinates").notNull(), // { x, y, width, height, points, etc }
  cellType: varchar("cell_type"), // for cell classification annotations
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const annotationsRelations = relations(annotations, ({ one }) => ({
  slide: one(slides, {
    fields: [annotations.slideId],
    references: [slides.id],
  }),
  user: one(users, {
    fields: [annotations.userId],
    references: [users.id],
  }),
}));

export const insertAnnotationSchema = createInsertSchema(annotations).omit({
  id: true,
  createdAt: true,
});
export type InsertAnnotation = z.infer<typeof insertAnnotationSchema>;
export type Annotation = typeof annotations.$inferSelect;

// Chat Messages - AI consultation chat history
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slideId: varchar("slide_id").references(() => slides.id),
  caseId: varchar("case_id").references(() => cases.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: varchar("role").notNull(), // user, assistant, system
  content: text("content").notNull(),
  imageContext: jsonb("image_context"), // { slideId, regionOfInterest, etc }
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  slide: one(slides, {
    fields: [chatMessages.slideId],
    references: [slides.id],
  }),
  case: one(cases, {
    fields: [chatMessages.caseId],
    references: [cases.id],
  }),
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;

// Model Registry - for tracking fine-tuned models
export const modelRegistry = pgTable("model_registry", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  modelType: varchar("model_type").notNull(), // vit, multimodal, classification
  version: varchar("version").notNull(),
  description: text("description"),
  status: varchar("status").default("inactive"), // active, inactive, training, failed
  basePath: varchar("base_path"),
  config: jsonb("config"),
  metrics: jsonb("metrics"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertModelRegistrySchema = createInsertSchema(modelRegistry).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertModelRegistry = z.infer<typeof insertModelRegistrySchema>;
export type ModelRegistry = typeof modelRegistry.$inferSelect;

// Automation Jobs - for background processing tasks
export const automationJobs = pgTable("automation_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  jobType: varchar("job_type").notNull(), // batch_analysis, enhancement, training, export
  status: varchar("status").default("queued"), // queued, running, completed, failed, cancelled
  progress: integer("progress").default(0),
  config: jsonb("config"),
  results: jsonb("results"),
  error: text("error"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const automationJobsRelations = relations(automationJobs, ({ one }) => ({
  user: one(users, {
    fields: [automationJobs.userId],
    references: [users.id],
  }),
}));

export const insertAutomationJobSchema = createInsertSchema(automationJobs).omit({
  id: true,
  createdAt: true,
});
export type InsertAutomationJob = z.infer<typeof insertAutomationJobSchema>;
export type AutomationJob = typeof automationJobs.$inferSelect;

// Training Datasets - for fine-tuning AI models
export const trainingDatasets = pgTable("training_datasets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  description: text("description"),
  datasetType: varchar("dataset_type").notNull(), // cell_classification, morphology, differential
  status: varchar("status").default("draft"), // draft, ready, training, archived
  sampleCount: integer("sample_count").default(0),
  labeledCount: integer("labeled_count").default(0),
  categories: jsonb("categories"), // { "neutrophil": 150, "lymphocyte": 120, ... }
  config: jsonb("config"), // dataset-specific configuration
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const trainingDatasetsRelations = relations(trainingDatasets, ({ one }) => ({
  user: one(users, {
    fields: [trainingDatasets.userId],
    references: [users.id],
  }),
}));

export const insertTrainingDatasetSchema = createInsertSchema(trainingDatasets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertTrainingDataset = z.infer<typeof insertTrainingDatasetSchema>;
export type TrainingDataset = typeof trainingDatasets.$inferSelect;

// Training Jobs - for model fine-tuning
export const trainingJobs = pgTable("training_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  modelId: varchar("model_id").references(() => modelRegistry.id),
  datasetId: varchar("dataset_id").references(() => trainingDatasets.id),
  name: varchar("name").notNull(),
  baseModel: varchar("base_model").notNull(), // gpt-4o, vit-base, etc.
  status: varchar("status").default("pending"), // pending, preparing, training, completed, failed, cancelled
  progress: integer("progress").default(0),
  epochs: integer("epochs").default(10),
  batchSize: integer("batch_size").default(32),
  learningRate: varchar("learning_rate").default("0.001"),
  config: jsonb("config"), // additional training config
  metrics: jsonb("metrics"), // { accuracy: 0.95, loss: 0.05, ... }
  logs: text("logs"),
  error: text("error"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const trainingJobsRelations = relations(trainingJobs, ({ one }) => ({
  user: one(users, {
    fields: [trainingJobs.userId],
    references: [users.id],
  }),
  model: one(modelRegistry, {
    fields: [trainingJobs.modelId],
    references: [modelRegistry.id],
  }),
  dataset: one(trainingDatasets, {
    fields: [trainingJobs.datasetId],
    references: [trainingDatasets.id],
  }),
}));

export const insertTrainingJobSchema = createInsertSchema(trainingJobs).omit({
  id: true,
  createdAt: true,
});
export type InsertTrainingJob = z.infer<typeof insertTrainingJobSchema>;
export type TrainingJob = typeof trainingJobs.$inferSelect;

// Human Feedback - RLHF/HITL for AI oversight
export const humanFeedback = pgTable("human_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  sourceType: varchar("source_type").notNull(), // analysis, automation_job, vqa, chat
  sourceId: varchar("source_id").notNull(), // ID of the analysis, job, etc.
  reviewStatus: varchar("review_status").default("pending"), // pending, approved, rejected, needs_correction
  rating: integer("rating"), // 1-5 scale for quality
  isCorrect: boolean("is_correct"), // was the AI output correct?
  correction: text("correction"), // human-provided correction text
  correctedData: jsonb("corrected_data"), // structured corrections (e.g., corrected cell counts)
  feedbackType: varchar("feedback_type"), // positive, negative, correction, clarification
  feedbackText: text("feedback_text"), // detailed feedback/notes
  originalOutput: text("original_output"), // snapshot of AI output for training
  confidence: real("confidence"), // human confidence in their assessment
  timeSpent: integer("time_spent"), // seconds spent reviewing
  tags: text("tags").array(), // categorization tags
  priority: varchar("priority").default("normal"), // normal, high, critical
  usedForTraining: boolean("used_for_training").default(false), // has this been exported for RLHF
  exportedAt: timestamp("exported_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const humanFeedbackRelations = relations(humanFeedback, ({ one }) => ({
  user: one(users, {
    fields: [humanFeedback.userId],
    references: [users.id],
  }),
}));

export const insertHumanFeedbackSchema = createInsertSchema(humanFeedback).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertHumanFeedback = z.infer<typeof insertHumanFeedbackSchema>;
export type HumanFeedback = typeof humanFeedback.$inferSelect;

// Specimen type options
export const SPECIMEN_TYPES = [
  { value: "blood_film", label: "Peripheral Blood Film" },
  { value: "bone_marrow_cytology", label: "Bone Marrow Cytology (Aspirate)" },
  { value: "bone_marrow_histology", label: "Bone Marrow Histology (Trephine)" },
  { value: "lymph_node_histology", label: "Lymph Node Histology" },
] as const;

// Stain type options
export const STAIN_TYPES = [
  { value: "giemsa", label: "Giemsa" },
  { value: "wright", label: "Wright" },
  { value: "wright_giemsa", label: "Wright-Giemsa" },
  { value: "h_and_e", label: "H&E (Hematoxylin & Eosin)" },
  { value: "perl", label: "Perl's Prussian Blue" },
  { value: "reticulin", label: "Reticulin" },
  { value: "pas", label: "PAS (Periodic Acid-Schiff)" },
  { value: "mpo", label: "Myeloperoxidase" },
  { value: "nse", label: "Non-specific Esterase" },
  { value: "other", label: "Other" },
] as const;

// Magnification options
export const MAGNIFICATION_OPTIONS = [
  { value: "10x", label: "10x (Low Power)" },
  { value: "20x", label: "20x (Medium Power)" },
  { value: "40x", label: "40x (High Power)" },
  { value: "100x_oil", label: "100x Oil Immersion" },
] as const;

// Cell types for hematology
export const CELL_TYPES = [
  { value: "neutrophil", label: "Neutrophil", color: "#3B82F6" },
  { value: "lymphocyte", label: "Lymphocyte", color: "#10B981" },
  { value: "monocyte", label: "Monocyte", color: "#8B5CF6" },
  { value: "eosinophil", label: "Eosinophil", color: "#F59E0B" },
  { value: "basophil", label: "Basophil", color: "#EF4444" },
  { value: "blast", label: "Blast", color: "#EC4899" },
  { value: "plasma_cell", label: "Plasma Cell", color: "#06B6D4" },
  { value: "erythrocyte", label: "Erythrocyte", color: "#DC2626" },
  { value: "platelet", label: "Platelet", color: "#9333EA" },
  { value: "megakaryocyte", label: "Megakaryocyte", color: "#0891B2" },
  { value: "promyelocyte", label: "Promyelocyte", color: "#7C3AED" },
  { value: "myelocyte", label: "Myelocyte", color: "#2563EB" },
  { value: "metamyelocyte", label: "Metamyelocyte", color: "#4F46E5" },
  { value: "band_neutrophil", label: "Band Neutrophil", color: "#6366F1" },
  { value: "atypical_lymphocyte", label: "Atypical Lymphocyte", color: "#059669" },
  { value: "nucleated_rbc", label: "Nucleated RBC", color: "#B91C1C" },
  { value: "other", label: "Other", color: "#6B7280" },
] as const;
