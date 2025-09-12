import { 
  users, 
  workspaces, 
  workspaceMembers, 
  feedbackBoards, 
  feedback, 
  aiAnalysis, 
  creditTransactions, 
  userImpact,
  type User, 
  type InsertUser, 
  type Workspace, 
  type InsertWorkspace,
  type FeedbackBoard,
  type InsertFeedbackBoard,
  type Feedback,
  type InsertFeedback,
  type AiAnalysis,
  type InsertAiAnalysis,
  type CreditTransaction,
  type InsertCreditTransaction,
  type UserImpact
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, gt, like, or } from "drizzle-orm";
import bcrypt from "bcryptjs";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  verifyUserPassword(email: string, password: string): Promise<User | undefined>;
  updateUserStripeInfo(userId: string, customerId: string, subscriptionId?: string): Promise<User | undefined>;

  // Workspace management
  getWorkspace(id: string): Promise<Workspace | undefined>;
  getUserWorkspaces(userId: string): Promise<Workspace[]>;
  createWorkspace(workspace: InsertWorkspace): Promise<Workspace>;
  updateWorkspace(id: string, updates: Partial<Workspace>): Promise<Workspace | undefined>;
  addWorkspaceMember(workspaceId: string, userId: string, role?: string): Promise<void>;
  removeWorkspaceMember(workspaceId: string, userId: string): Promise<void>;
  getWorkspaceMembers(workspaceId: string): Promise<User[]>;

  // Feedback management
  getFeedbackBoard(id: string): Promise<FeedbackBoard | undefined>;
  getWorkspaceFeedbackBoards(workspaceId: string): Promise<FeedbackBoard[]>;
  createFeedbackBoard(board: InsertFeedbackBoard): Promise<FeedbackBoard>;
  updateFeedbackBoard(id: string, updates: Partial<FeedbackBoard>): Promise<FeedbackBoard | undefined>;
  
  getFeedback(id: string): Promise<Feedback | undefined>;
  getBoardFeedback(boardId: string, limit?: number, offset?: number): Promise<Feedback[]>;
  getWorkspaceFeedback(workspaceId: string, limit?: number, offset?: number): Promise<Feedback[]>;
  createFeedback(feedbackData: InsertFeedback): Promise<Feedback>;
  updateFeedback(id: string, updates: Partial<Feedback>): Promise<Feedback | undefined>;
  searchFeedback(workspaceId: string, query: string, limit?: number): Promise<Feedback[]>;

  // Credit management
  getWorkspaceCredits(workspaceId: string): Promise<{ available: number; used: number }>;
  reserveCredits(workspaceId: string, amount: number): Promise<boolean>;
  consumeCredits(workspaceId: string, amount: number, description: string, userId?: string, relatedEntityId?: string): Promise<void>;
  rollbackCredits(workspaceId: string, amount: number): Promise<void>;
  addCredits(workspaceId: string, amount: number, description: string, userId?: string): Promise<void>;
  getCreditTransactions(workspaceId: string, limit?: number): Promise<CreditTransaction[]>;

  // AI Analysis
  createAiAnalysis(analysis: InsertAiAnalysis): Promise<AiAnalysis>;
  getAiAnalysis(feedbackId: string): Promise<AiAnalysis[]>;
  getWorkspaceAiAnalysis(workspaceId: string, limit?: number): Promise<AiAnalysis[]>;

  // User Impact
  getUserImpact(userId: string, workspaceId: string): Promise<UserImpact | undefined>;
  updateUserImpact(userId: string, workspaceId: string, updates: Partial<UserImpact>): Promise<UserImpact>;
  getTopContributors(workspaceId: string, limit?: number): Promise<(UserImpact & { user: User })[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const [user] = await db
      .insert(users)
      .values({ ...insertUser, password: hashedPassword })
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async verifyUserPassword(email: string, password: string): Promise<User | undefined> {
    const user = await this.getUserByEmail(email);
    if (!user) return undefined;
    
    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : undefined;
  }

  async updateUserStripeInfo(userId: string, customerId: string, subscriptionId?: string): Promise<User | undefined> {
    const updates: Partial<User> = { stripeCustomerId: customerId };
    if (subscriptionId) updates.stripeSubscriptionId = subscriptionId;
    
    return this.updateUser(userId, updates);
  }

  async getWorkspace(id: string): Promise<Workspace | undefined> {
    const [workspace] = await db.select().from(workspaces).where(eq(workspaces.id, id));
    return workspace || undefined;
  }

  async getUserWorkspaces(userId: string): Promise<(Workspace & { userRole: string })[]> {
    const result = await db
      .select({ 
        workspace: workspaces,
        memberRole: workspaceMembers.role
      })
      .from(workspaces)
      .leftJoin(workspaceMembers, eq(workspaces.id, workspaceMembers.workspaceId))
      .where(
        or(
          eq(workspaces.ownerId, userId),
          eq(workspaceMembers.userId, userId)
        )
      );
    
    return result.map(r => ({
      ...r.workspace,
      userRole: r.workspace.ownerId === userId ? 'owner' : (r.memberRole || 'member')
    }));
  }

  async createWorkspace(workspace: InsertWorkspace): Promise<Workspace> {
    const [newWorkspace] = await db.insert(workspaces).values(workspace).returning();
    return newWorkspace;
  }

  async updateWorkspace(id: string, updates: Partial<Workspace>): Promise<Workspace | undefined> {
    const [workspace] = await db
      .update(workspaces)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(workspaces.id, id))
      .returning();
    return workspace || undefined;
  }

  async addWorkspaceMember(workspaceId: string, userId: string, role: string = 'member'): Promise<void> {
    await db.insert(workspaceMembers).values({
      workspaceId,
      userId,
      role
    });
  }

  async removeWorkspaceMember(workspaceId: string, userId: string): Promise<void> {
    await db
      .delete(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, userId)
        )
      );
  }

  async getWorkspaceMembers(workspaceId: string): Promise<User[]> {
    const result = await db
      .select({ user: users })
      .from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(eq(workspaceMembers.workspaceId, workspaceId));
    
    return result.map(r => r.user);
  }

  async getUserRoleInWorkspace(userId: string, workspaceId: string): Promise<string | null> {
    // Check if user is the workspace owner
    const workspace = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId))
      .limit(1);
    
    if (workspace.length > 0 && workspace[0].ownerId === userId) {
      return 'owner';
    }

    // Check workspace member role
    const member = await db
      .select({ role: workspaceMembers.role })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, userId)
        )
      )
      .limit(1);
    
    return member.length > 0 ? member[0].role : null;
  }

  async getFeedbackBoard(id: string): Promise<FeedbackBoard | undefined> {
    const [board] = await db.select().from(feedbackBoards).where(eq(feedbackBoards.id, id));
    return board || undefined;
  }

  async getWorkspaceFeedbackBoards(workspaceId: string): Promise<FeedbackBoard[]> {
    return await db
      .select()
      .from(feedbackBoards)
      .where(eq(feedbackBoards.workspaceId, workspaceId))
      .orderBy(desc(feedbackBoards.createdAt));
  }

  async createFeedbackBoard(board: InsertFeedbackBoard): Promise<FeedbackBoard> {
    const [newBoard] = await db.insert(feedbackBoards).values(board).returning();
    return newBoard;
  }

  async updateFeedbackBoard(id: string, updates: Partial<FeedbackBoard>): Promise<FeedbackBoard | undefined> {
    const [board] = await db
      .update(feedbackBoards)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(feedbackBoards.id, id))
      .returning();
    return board || undefined;
  }

  async getFeedback(id: string): Promise<Feedback | undefined> {
    const [feedbackItem] = await db.select().from(feedback).where(eq(feedback.id, id));
    return feedbackItem || undefined;
  }

  async getBoardFeedback(boardId: string, limit: number = 50, offset: number = 0): Promise<Feedback[]> {
    return await db
      .select()
      .from(feedback)
      .where(eq(feedback.boardId, boardId))
      .orderBy(desc(feedback.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getWorkspaceFeedback(workspaceId: string, limit: number = 50, offset: number = 0): Promise<Feedback[]> {
    return await db
      .select({ feedback: feedback })
      .from(feedback)
      .innerJoin(feedbackBoards, eq(feedback.boardId, feedbackBoards.id))
      .where(eq(feedbackBoards.workspaceId, workspaceId))
      .orderBy(desc(feedback.createdAt))
      .limit(limit)
      .offset(offset)
      .then(results => results.map(r => r.feedback));
  }

  async createFeedback(feedbackData: InsertFeedback): Promise<Feedback> {
    const [newFeedback] = await db.insert(feedback).values(feedbackData).returning();
    return newFeedback;
  }

  async updateFeedback(id: string, updates: Partial<Feedback>): Promise<Feedback | undefined> {
    const [feedbackItem] = await db
      .update(feedback)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(feedback.id, id))
      .returning();
    return feedbackItem || undefined;
  }

  async searchFeedback(workspaceId: string, query: string, limit: number = 20): Promise<Feedback[]> {
    return await db
      .select({ feedback: feedback })
      .from(feedback)
      .innerJoin(feedbackBoards, eq(feedback.boardId, feedbackBoards.id))
      .where(
        and(
          eq(feedbackBoards.workspaceId, workspaceId),
          or(
            like(feedback.title, `%${query}%`),
            like(feedback.description, `%${query}%`)
          )
        )
      )
      .orderBy(desc(feedback.createdAt))
      .limit(limit)
      .then(results => results.map(r => r.feedback));
  }

  async getWorkspaceCredits(workspaceId: string): Promise<{ available: number; used: number }> {
    const workspace = await this.getWorkspace(workspaceId);
    if (!workspace) throw new Error('Workspace not found');
    
    return {
      available: workspace.creditsAvailable,
      used: workspace.creditsUsed
    };
  }

  async reserveCredits(workspaceId: string, amount: number): Promise<boolean> {
    const workspace = await this.getWorkspace(workspaceId);
    if (!workspace || workspace.creditsAvailable < amount) {
      return false;
    }
    return true;
  }

  async consumeCredits(workspaceId: string, amount: number, description: string, userId?: string, relatedEntityId?: string): Promise<void> {
    await db.transaction(async (tx) => {
      // Update workspace credits
      await tx
        .update(workspaces)
        .set({
          creditsAvailable: sql`${workspaces.creditsAvailable} - ${amount}`,
          creditsUsed: sql`${workspaces.creditsUsed} + ${amount}`,
          updatedAt: new Date()
        })
        .where(eq(workspaces.id, workspaceId));

      // Record transaction
      await tx.insert(creditTransactions).values({
        workspaceId,
        userId,
        amount: -amount,
        type: 'usage',
        description,
        relatedEntityId
      });
    });
  }

  async rollbackCredits(workspaceId: string, amount: number): Promise<void> {
    await db
      .update(workspaces)
      .set({
        creditsAvailable: sql`${workspaces.creditsAvailable} + ${amount}`,
        creditsUsed: sql`${workspaces.creditsUsed} - ${amount}`,
        updatedAt: new Date()
      })
      .where(eq(workspaces.id, workspaceId));
  }

  async addCredits(workspaceId: string, amount: number, description: string, userId?: string): Promise<void> {
    await db.transaction(async (tx) => {
      // Update workspace credits
      await tx
        .update(workspaces)
        .set({
          creditsAvailable: sql`${workspaces.creditsAvailable} + ${amount}`,
          updatedAt: new Date()
        })
        .where(eq(workspaces.id, workspaceId));

      // Record transaction
      await tx.insert(creditTransactions).values({
        workspaceId,
        userId,
        amount,
        type: 'purchase',
        description
      });
    });
  }

  async getCreditTransactions(workspaceId: string, limit: number = 50): Promise<CreditTransaction[]> {
    return await db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.workspaceId, workspaceId))
      .orderBy(desc(creditTransactions.createdAt))
      .limit(limit);
  }

  async createAiAnalysis(analysis: InsertAiAnalysis): Promise<AiAnalysis> {
    const [newAnalysis] = await db.insert(aiAnalysis).values(analysis).returning();
    return newAnalysis;
  }

  async getAiAnalysis(feedbackId: string): Promise<AiAnalysis[]> {
    return await db
      .select()
      .from(aiAnalysis)
      .where(eq(aiAnalysis.feedbackId, feedbackId))
      .orderBy(desc(aiAnalysis.createdAt));
  }

  async getWorkspaceAiAnalysis(workspaceId: string, limit: number = 50): Promise<AiAnalysis[]> {
    return await db
      .select()
      .from(aiAnalysis)
      .where(eq(aiAnalysis.workspaceId, workspaceId))
      .orderBy(desc(aiAnalysis.createdAt))
      .limit(limit);
  }

  async getUserImpact(userId: string, workspaceId: string): Promise<UserImpact | undefined> {
    const [impact] = await db
      .select()
      .from(userImpact)
      .where(
        and(
          eq(userImpact.userId, userId),
          eq(userImpact.workspaceId, workspaceId)
        )
      );
    return impact || undefined;
  }

  async updateUserImpact(userId: string, workspaceId: string, updates: Partial<UserImpact>): Promise<UserImpact> {
    const existing = await this.getUserImpact(userId, workspaceId);
    
    if (existing) {
      const [updated] = await db
        .update(userImpact)
        .set({ ...updates, lastCalculated: new Date() })
        .where(
          and(
            eq(userImpact.userId, userId),
            eq(userImpact.workspaceId, workspaceId)
          )
        )
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(userImpact)
        .values({
          userId,
          workspaceId,
          ...updates,
          lastCalculated: new Date()
        })
        .returning();
      return created;
    }
  }

  async getTopContributors(workspaceId: string, limit: number = 10): Promise<(UserImpact & { user: User })[]> {
    const result = await db
      .select({
        impact: userImpact,
        user: users
      })
      .from(userImpact)
      .innerJoin(users, eq(userImpact.userId, users.id))
      .where(eq(userImpact.workspaceId, workspaceId))
      .orderBy(desc(userImpact.contributionScore))
      .limit(limit);

    return result.map(r => ({ ...r.impact, user: r.user }));
  }
}

export const storage = new DatabaseStorage();
