import type { Express } from "express";
import { createServer, type Server } from "http";
import Stripe from "stripe";
import { storage } from "./storage";
import { aiService } from "./services/openai";
import { generateToken, authenticateToken, requireWorkspaceAccess, optionalAuth, type AuthRequest } from "./services/auth";
import { insertUserSchema, insertFeedbackSchema, insertWorkspaceSchema, insertFeedbackBoardSchema } from "@shared/schema";
import { z } from "zod";

// Initialize Stripe
if (!process.env.STRIPE_SECRET_KEY) {
  console.warn('STRIPE_SECRET_KEY not set, payment functionality will be disabled');
}

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-08-27.basil",
}) : null;

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ error: "User already exists" });
      }

      const user = await storage.createUser(userData);
      
      // Create default workspace for new user
      const defaultWorkspace = await storage.createWorkspace({
        name: `${userData.firstName || userData.username}'s Workspace`,
        slug: `${userData.username}-workspace`,
        ownerId: user.id,
        subscriptionTier: 'starter',
        creditsAvailable: 50, // Free starter credits
        creditsUsed: 0
      });
      
      const token = generateToken(user, defaultWorkspace.id);
      
      res.json({ user: { ...user, password: undefined }, token });
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password required" });
      }

      const user = await storage.verifyUserPassword(email, password);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = generateToken(user);
      res.json({ user: { ...user, password: undefined }, token });
    } catch (error: any) {
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: AuthRequest, res) => {
    res.json({ user: { ...req.user!, password: undefined } });
  });

  // Workspace routes
  app.get("/api/workspaces", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const workspaces = await storage.getUserWorkspaces(req.user!.id);
      res.json(workspaces);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch workspaces" });
    }
  });

  app.post("/api/workspaces", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const workspaceData = insertWorkspaceSchema.parse({
        ...req.body,
        ownerId: req.user!.id
      });
      
      const workspace = await storage.createWorkspace(workspaceData);
      res.json(workspace);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Workspace creation failed" });
    }
  });

  app.get("/api/workspaces/:workspaceId", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const workspace = await storage.getWorkspace(req.params.workspaceId);
      if (!workspace) {
        return res.status(404).json({ error: "Workspace not found" });
      }
      res.json(workspace);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch workspace" });
    }
  });

  app.get("/api/workspaces/:workspaceId/role", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const userRole = await storage.getUserRoleInWorkspace(req.user!.id, req.params.workspaceId);
      if (!userRole) {
        return res.status(403).json({ error: "User not found in workspace" });
      }
      res.json({ role: userRole });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch user role" });
    }
  });

  // Credits routes
  app.get("/api/workspaces/:workspaceId/credits", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const credits = await storage.getWorkspaceCredits(req.params.workspaceId);
      const transactions = await storage.getCreditTransactions(req.params.workspaceId, 10);
      res.json({ credits, recentTransactions: transactions });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch credit information" });
    }
  });

  app.get("/api/workspaces/:workspaceId/credits/transactions", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const transactions = await storage.getCreditTransactions(req.params.workspaceId, limit);
      res.json(transactions);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch credit transactions" });
    }
  });

  // Feedback routes
  app.get("/api/workspaces/:workspaceId/feedback", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      
      const feedbackItems = await storage.getWorkspaceFeedback(req.params.workspaceId, limit, offset);
      res.json(feedbackItems);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  app.post("/api/workspaces/:workspaceId/feedback", optionalAuth, async (req: AuthRequest, res) => {
    try {
      // Get workspace's default board or create one
      const workspaceId = req.params.workspaceId;
      let boards = await storage.getWorkspaceFeedbackBoards(workspaceId);
      
      if (boards.length === 0) {
        // Create default board
        const defaultBoard = await storage.createFeedbackBoard({
          workspaceId,
          name: "General Feedback",
          description: "General feedback and suggestions",
          isPublic: true
        });
        boards = [defaultBoard];
      }

      const feedbackData = insertFeedbackSchema.parse({
        boardId: boards[0].id,
        userId: req.user?.id || null,
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        userEmail: req.body.userEmail,
        userName: req.body.userName
      });

      const feedback = await storage.createFeedback(feedbackData);

      // Auto-categorize with AI (micro intelligence - 0.1 credits)
      if (await storage.reserveCredits(workspaceId, 0.1)) {
        try {
          const categorization = await aiService.categorizeFeedback(feedback.title, feedback.description);
          
          await storage.updateFeedback(feedback.id, {
            category: categorization.category,
            metadata: { 
              ...(feedback.metadata as object || {}), 
              aiCategorization: categorization,
              autoProcessed: true
            }
          });

          await storage.consumeCredits(
            workspaceId, 
            0.1, 
            "Auto-categorization", 
            req.user?.id, 
            feedback.id
          );
        } catch (error) {
          await storage.rollbackCredits(workspaceId, 0.1);
          console.error('Auto-categorization failed:', error);
        }
      }

      res.json(feedback);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Feedback creation failed" });
    }
  });

  app.get("/api/workspaces/:workspaceId/search", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const query = req.query.q as string;
      if (!query || query.trim().length < 2) {
        return res.status(400).json({ error: "Search query must be at least 2 characters" });
      }

      const results = await storage.searchFeedback(req.params.workspaceId, query.trim());
      res.json(results);
    } catch (error: any) {
      res.status(500).json({ error: "Search failed" });
    }
  });

  // AI Analysis routes
  app.post("/api/feedback/:feedbackId/analyze/acknowledgment", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const feedback = await storage.getFeedback(req.params.feedbackId);
      if (!feedback) {
        return res.status(404).json({ error: "Feedback not found" });
      }

      // Get workspace from feedback board
      const board = await storage.getFeedbackBoard(feedback.boardId);
      if (!board) {
        return res.status(404).json({ error: "Board not found" });
      }

      const workspaceId = board.workspaceId;
      const creditsCost = 0.5;

      // Check credit availability
      if (!(await storage.reserveCredits(workspaceId, creditsCost))) {
        return res.status(402).json({ error: "Insufficient credits" });
      }

      try {
        // Get user and impact data
        const user = feedback.userId ? await storage.getUser(feedback.userId) : null;
        const userImpact = feedback.userId ? await storage.getUserImpact(feedback.userId, workspaceId) : null;

        // Count similar feedback (simple implementation)
        const allFeedback = await storage.getWorkspaceFeedback(workspaceId, 1000);
        const similarCount = allFeedback.filter(f => 
          f.id !== feedback.id && 
          (f.category === feedback.category || 
           f.title.toLowerCase().includes(feedback.title.toLowerCase().split(' ')[0]))
        ).length;

        // Generate AI acknowledgment
        const result = await aiService.generateSmartAcknowledgment(feedback, user || null, userImpact || null, similarCount);

        // Save analysis
        const analysis = await storage.createAiAnalysis({
          feedbackId: feedback.id,
          workspaceId,
          analysisType: 'smart_acknowledgment',
          creditsCost: creditsCost.toString(),
          result: result as any,
          confidence: result.confidence.toString(),
          performedById: req.user!.id
        });

        // Consume credits
        await storage.consumeCredits(
          workspaceId,
          creditsCost,
          "Smart acknowledgment",
          req.user!.id,
          analysis.id
        );

        res.json({ analysis, result });
      } catch (error) {
        await storage.rollbackCredits(workspaceId, creditsCost);
        throw error;
      }
    } catch (error: any) {
      console.error('Acknowledgment generation failed:', error);
      res.status(500).json({ error: "AI analysis failed" });
    }
  });

  app.post("/api/workspaces/:workspaceId/analyze/patterns", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const workspaceId = req.params.workspaceId;
      const creditsCost = 1;

      if (!(await storage.reserveCredits(workspaceId, creditsCost))) {
        return res.status(402).json({ error: "Insufficient credits" });
      }

      try {
        // Get recent feedback for pattern analysis
        const recentFeedback = await storage.getWorkspaceFeedback(workspaceId, 200);
        
        const result = await aiService.detectPatterns(recentFeedback);

        const analysis = await storage.createAiAnalysis({
          workspaceId,
          analysisType: 'pattern_detection',
          creditsCost: creditsCost.toString(),
          result: result as any,
          confidence: result.confidence.toString(),
          performedById: req.user!.id
        });

        await storage.consumeCredits(
          workspaceId,
          creditsCost,
          "Pattern detection",
          req.user!.id,
          analysis.id
        );

        res.json({ analysis, result });
      } catch (error) {
        await storage.rollbackCredits(workspaceId, creditsCost);
        throw error;
      }
    } catch (error: any) {
      console.error('Pattern detection failed:', error);
      res.status(500).json({ error: "Pattern analysis failed" });
    }
  });

  app.post("/api/feedback/:feedbackId/analyze/context", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const feedback = await storage.getFeedback(req.params.feedbackId);
      if (!feedback) {
        return res.status(404).json({ error: "Feedback not found" });
      }

      const board = await storage.getFeedbackBoard(feedback.boardId);
      if (!board) {
        return res.status(404).json({ error: "Board not found" });
      }

      const workspaceId = board.workspaceId;
      const creditsCost = 3;

      if (!(await storage.reserveCredits(workspaceId, creditsCost))) {
        return res.status(402).json({ error: "Insufficient credits" });
      }

      try {
        // Get related feedback
        const allFeedback = await storage.getWorkspaceFeedback(workspaceId, 500);
        const relatedFeedback = allFeedback.filter(f => 
          f.id !== feedback.id && 
          (f.category === feedback.category || 
           f.title.toLowerCase().includes(feedback.title.toLowerCase().split(' ')[0]))
        ).slice(0, 10);

        const result = await aiService.performContextAnalysis(feedback, relatedFeedback);

        const analysis = await storage.createAiAnalysis({
          feedbackId: feedback.id,
          workspaceId,
          analysisType: 'context_analysis',
          creditsCost: creditsCost.toString(),
          result: result as any,
          confidence: result.confidence.toString(),
          performedById: req.user!.id
        });

        await storage.consumeCredits(
          workspaceId,
          creditsCost,
          "Context analysis",
          req.user!.id,
          analysis.id
        );

        res.json({ analysis, result });
      } catch (error) {
        await storage.rollbackCredits(workspaceId, creditsCost);
        throw error;
      }
    } catch (error: any) {
      console.error('Context analysis failed:', error);
      res.status(500).json({ error: "Context analysis failed" });
    }
  });

  app.post("/api/feedback/:feedbackId/analyze/deep", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const feedback = await storage.getFeedback(req.params.feedbackId);
      if (!feedback) {
        return res.status(404).json({ error: "Feedback not found" });
      }

      const board = await storage.getFeedbackBoard(feedback.boardId);
      if (!board) {
        return res.status(404).json({ error: "Board not found" });
      }

      const workspaceId = board.workspaceId;
      const creditsCost = 5;

      if (!(await storage.reserveCredits(workspaceId, creditsCost))) {
        return res.status(402).json({ error: "Insufficient credits" });
      }

      try {
        const result = await aiService.performDeepIntelligence(feedback);

        const analysis = await storage.createAiAnalysis({
          feedbackId: feedback.id,
          workspaceId,
          analysisType: 'deep_intelligence',
          creditsCost: creditsCost.toString(),
          result: result as any,
          confidence: result.confidence.toString(),
          performedById: req.user!.id
        });

        await storage.consumeCredits(
          workspaceId,
          creditsCost,
          "Deep intelligence analysis",
          req.user!.id,
          analysis.id
        );

        res.json({ analysis, result });
      } catch (error) {
        await storage.rollbackCredits(workspaceId, creditsCost);
        throw error;
      }
    } catch (error: any) {
      console.error('Deep intelligence analysis failed:', error);
      res.status(500).json({ error: "Deep analysis failed" });
    }
  });

  // User impact routes
  app.get("/api/workspaces/:workspaceId/impact/contributors", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const contributors = await storage.getTopContributors(req.params.workspaceId, limit);
      res.json(contributors);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch top contributors" });
    }
  });

  app.get("/api/workspaces/:workspaceId/impact/:userId", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const impact = await storage.getUserImpact(req.params.userId, req.params.workspaceId);
      if (!impact) {
        // Create initial impact record
        const initialImpact = await storage.updateUserImpact(req.params.userId, req.params.workspaceId, {
          feedbackImplemented: 0,
          usersHelped: 0,
          revenueImpact: '0',
          contributionScore: 0,
          badges: []
        });
        return res.json(initialImpact);
      }
      res.json(impact);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch user impact" });
    }
  });

  // Stripe integration for credit purchases
  if (stripe) {
    app.post("/api/create-payment-intent", authenticateToken, async (req: AuthRequest, res) => {
      try {
        const { amount, workspaceId, creditPack } = req.body;
        
        if (!amount || amount < 100) { // Minimum $1.00
          return res.status(400).json({ error: "Invalid amount" });
        }

        const paymentIntent = await stripe.paymentIntents.create({
          amount: Math.round(amount * 100), // Convert to cents
          currency: "usd",
          metadata: {
            userId: req.user!.id,
            workspaceId: workspaceId || '',
            creditPack: creditPack || '',
            type: 'credit_purchase'
          }
        });

        res.json({ clientSecret: paymentIntent.client_secret });
      } catch (error: any) {
        console.error('Payment intent creation failed:', error);
        res.status(500).json({ error: "Payment processing failed" });
      }
    });

    // Webhook to handle successful payments
    app.post("/api/stripe/webhook", async (req, res) => {
      const sig = req.headers['stripe-signature'] as string;
      
      try {
        const event = stripe.webhooks.constructEvent(
          req.body,
          sig,
          process.env.STRIPE_WEBHOOK_SECRET || ''
        );

        if (event.type === 'payment_intent.succeeded') {
          const paymentIntent = event.data.object;
          const { userId, workspaceId, creditPack } = paymentIntent.metadata;

          if (workspaceId && creditPack) {
            // Credit pack mapping
            const creditPacks: Record<string, { credits: number; name: string }> = {
              'starter': { credits: 100, name: 'Starter Pack' },
              'boost': { credits: 500, name: 'Boost Pack' },
              'scale': { credits: 2000, name: 'Scale Pack' },
              'bulk': { credits: 10000, name: 'Bulk Pack' }
            };

            const pack = creditPacks[creditPack];
            if (pack) {
              await storage.addCredits(
                workspaceId,
                pack.credits,
                `${pack.name} purchase`,
                userId
              );
            }
          }
        }

        res.json({ received: true });
      } catch (error) {
        console.error('Webhook error:', error);
        res.status(400).send('Webhook signature verification failed');
      }
    });
  }

  // Dashboard metrics
  app.get("/api/workspaces/:workspaceId/metrics", authenticateToken, requireWorkspaceAccess, async (req: AuthRequest, res) => {
    try {
      const workspaceId = req.params.workspaceId;
      
      // Get basic counts
      const allFeedback = await storage.getWorkspaceFeedback(workspaceId, 1000);
      const recentFeedback = allFeedback.filter(f => {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return new Date(f.createdAt) > weekAgo;
      });

      const credits = await storage.getWorkspaceCredits(workspaceId);
      const recentAnalysis = await storage.getWorkspaceAiAnalysis(workspaceId, 100);
      const weeklyAnalysis = recentAnalysis.filter(a => {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return new Date(a.createdAt) > weekAgo;
      });

      const metrics = {
        feedbackThisWeek: recentFeedback.length,
        creditsUsed: weeklyAnalysis.reduce((sum, a) => sum + parseFloat(a.creditsCost), 0),
        totalFeedback: allFeedback.length,
        creditsAvailable: credits.available,
        userSatisfaction: 92, // Mock data - would calculate from actual user feedback
        revenueImpact: 47000 // Mock data - would calculate from impact tracking
      };

      res.json(metrics);
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch metrics" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
