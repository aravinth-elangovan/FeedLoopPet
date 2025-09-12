import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, jsonb, decimal, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const subscriptionTierEnum = pgEnum('subscription_tier', ['starter', 'professional', 'growth', 'enterprise']);
export const feedbackStatusEnum = pgEnum('feedback_status', ['open', 'under_review', 'planned', 'in_progress', 'completed', 'declined']);
export const feedbackCategoryEnum = pgEnum('feedback_category', ['bug', 'feature', 'improvement', 'question', 'praise']);
export const aiAnalysisTypeEnum = pgEnum('ai_analysis_type', ['smart_acknowledgment', 'pattern_detection', 'context_analysis', 'deep_intelligence']);

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  avatarUrl: text("avatar_url"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Workspaces table
export const workspaces = pgTable("workspaces", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  ownerId: varchar("owner_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  subscriptionTier: subscriptionTierEnum("subscription_tier").default('starter').notNull(),
  creditsAvailable: integer("credits_available").default(50).notNull(),
  creditsUsed: integer("credits_used").default(0).notNull(),
  settings: jsonb("settings").default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Workspace members table
export const workspaceMembers = pgTable("workspace_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text("role").default('member').notNull(), // owner, admin, member
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

// Feedback boards table
export const feedbackBoards = pgTable("feedback_boards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  description: text("description"),
  isPublic: boolean("is_public").default(false),
  settings: jsonb("settings").default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Feedback items table
export const feedback = pgTable("feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  boardId: varchar("board_id").notNull().references(() => feedbackBoards.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: feedbackCategoryEnum("category").default('feature').notNull(),
  status: feedbackStatusEnum("status").default('open').notNull(),
  votes: integer("votes").default(0).notNull(),
  userEmail: text("user_email"), // For anonymous feedback
  userName: text("user_name"), // For anonymous feedback
  tags: jsonb("tags").default([]),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// AI analysis table
export const aiAnalysis = pgTable("ai_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  feedbackId: varchar("feedback_id").references(() => feedback.id, { onDelete: 'cascade' }),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  analysisType: aiAnalysisTypeEnum("analysis_type").notNull(),
  creditsCost: decimal("credits_cost", { precision: 10, scale: 2 }).notNull(),
  result: jsonb("result").notNull(),
  confidence: decimal("confidence", { precision: 3, scale: 2 }),
  performedById: varchar("performed_by_id").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Credit transactions table
export const creditTransactions = pgTable("credit_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }),
  amount: integer("amount").notNull(), // Positive for purchases, negative for usage
  type: text("type").notNull(), // purchase, usage, refund, bonus
  description: text("description").notNull(),
  relatedEntityId: varchar("related_entity_id"), // AI analysis ID, subscription ID, etc.
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User impact tracking table
export const userImpact = pgTable("user_impact", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  feedbackImplemented: integer("feedback_implemented").default(0).notNull(),
  usersHelped: integer("users_helped").default(0).notNull(),
  revenueImpact: decimal("revenue_impact", { precision: 15, scale: 2 }).default('0').notNull(),
  contributionScore: integer("contribution_score").default(0).notNull(),
  badges: jsonb("badges").default([]),
  lastCalculated: timestamp("last_calculated").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  workspaces: many(workspaces),
  workspaceMemberships: many(workspaceMembers),
  feedback: many(feedback),
  aiAnalysis: many(aiAnalysis),
  creditTransactions: many(creditTransactions),
  userImpact: many(userImpact),
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(users, {
    fields: [workspaces.ownerId],
    references: [users.id],
  }),
  members: many(workspaceMembers),
  feedbackBoards: many(feedbackBoards),
  feedback: many(feedback),
  aiAnalysis: many(aiAnalysis),
  creditTransactions: many(creditTransactions),
  userImpact: many(userImpact),
}));

export const workspaceMembersRelations = relations(workspaceMembers, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [workspaceMembers.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [workspaceMembers.userId],
    references: [users.id],
  }),
}));

export const feedbackBoardsRelations = relations(feedbackBoards, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [feedbackBoards.workspaceId],
    references: [workspaces.id],
  }),
  feedback: many(feedback),
}));

export const feedbackRelations = relations(feedback, ({ one, many }) => ({
  board: one(feedbackBoards, {
    fields: [feedback.boardId],
    references: [feedbackBoards.id],
  }),
  user: one(users, {
    fields: [feedback.userId],
    references: [users.id],
  }),
  aiAnalysis: many(aiAnalysis),
}));

export const aiAnalysisRelations = relations(aiAnalysis, ({ one }) => ({
  feedback: one(feedback, {
    fields: [aiAnalysis.feedbackId],
    references: [feedback.id],
  }),
  workspace: one(workspaces, {
    fields: [aiAnalysis.workspaceId],
    references: [workspaces.id],
  }),
  performedBy: one(users, {
    fields: [aiAnalysis.performedById],
    references: [users.id],
  }),
}));

export const creditTransactionsRelations = relations(creditTransactions, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [creditTransactions.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [creditTransactions.userId],
    references: [users.id],
  }),
}));

export const userImpactRelations = relations(userImpact, ({ one }) => ({
  user: one(users, {
    fields: [userImpact.userId],
    references: [users.id],
  }),
  workspace: one(workspaces, {
    fields: [userImpact.workspaceId],
    references: [workspaces.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWorkspaceSchema = createInsertSchema(workspaces).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFeedbackBoardSchema = createInsertSchema(feedbackBoards).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFeedbackSchema = createInsertSchema(feedback).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAiAnalysisSchema = createInsertSchema(aiAnalysis).omit({
  id: true,
  createdAt: true,
});

export const insertCreditTransactionSchema = createInsertSchema(creditTransactions).omit({
  id: true,
  createdAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Workspace = typeof workspaces.$inferSelect;
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;
export type FeedbackBoard = typeof feedbackBoards.$inferSelect;
export type Feedback = typeof feedback.$inferSelect;
export type AiAnalysis = typeof aiAnalysis.$inferSelect;
export type CreditTransaction = typeof creditTransactions.$inferSelect;
export type UserImpact = typeof userImpact.$inferSelect;
export type InsertWorkspace = z.infer<typeof insertWorkspaceSchema>;
export type InsertFeedbackBoard = z.infer<typeof insertFeedbackBoardSchema>;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type InsertAiAnalysis = z.infer<typeof insertAiAnalysisSchema>;
export type InsertCreditTransaction = z.infer<typeof insertCreditTransactionSchema>;
