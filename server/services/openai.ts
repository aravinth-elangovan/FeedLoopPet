import OpenAI from "openai";
import type { Feedback, User, UserImpact } from "@shared/schema";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

export interface SmartAcknowledgmentResult {
  message: string;
  personalizedElements: string[];
  similarFeedbackCount: number;
  confidence: number;
}

export interface PatternDetectionResult {
  patterns: Array<{
    topic: string;
    trend: 'increasing' | 'decreasing' | 'stable' | 'emerging';
    frequency: number;
    sentiment: 'positive' | 'negative' | 'neutral';
    urgency: 'low' | 'medium' | 'high';
    affectedSegments: string[];
    description: string;
  }>;
  summary: string;
  confidence: number;
}

export interface ContextAnalysisResult {
  businessImpact: {
    severity: 'low' | 'medium' | 'high' | 'critical';
    affectedUsers: number;
    revenueRisk: number;
    implementationEffort: 'low' | 'medium' | 'high';
  };
  recommendations: string[];
  similarIssues: string[];
  rootCause: string;
  confidence: number;
}

export interface DeepIntelligenceResult {
  revenueImpact: {
    potential: number;
    confidence: number;
    timeframe: string;
  };
  roiAnalysis: {
    investmentRequired: number;
    expectedReturn: number;
    paybackPeriod: string;
  };
  competitiveIntelligence: {
    marketDemand: 'low' | 'medium' | 'high';
    competitorGaps: string[];
    strategicValue: number;
  };
  predictiveTrends: {
    futureRequests: number;
    trendDirection: 'increasing' | 'decreasing' | 'stable';
  };
  recommendations: string[];
  confidence: number;
}

export class AIService {
  async generateSmartAcknowledgment(
    feedback: Feedback,
    user: User | null,
    userImpact: UserImpact | null,
    similarFeedbackCount: number
  ): Promise<SmartAcknowledgmentResult> {
    const prompt = `
    Generate a personalized acknowledgment for user feedback that makes them feel genuinely heard and valued.
    
    Feedback details:
    - Title: ${feedback.title}
    - Description: ${feedback.description}
    - Category: ${feedback.category}
    
    User context:
    - Name: ${user?.firstName || feedback.userName || 'User'}
    - Is returning contributor: ${user && userImpact ? 'yes' : 'no'}
    ${userImpact ? `- Previous contributions: ${userImpact.feedbackImplemented} implemented features` : ''}
    ${userImpact ? `- Users helped: ${userImpact.usersHelped}` : ''}
    ${userImpact ? `- Contribution score: ${userImpact.contributionScore}` : ''}
    
    Context:
    - Similar feedback count: ${similarFeedbackCount}
    
    Requirements:
    1. Address the user by name if available
    2. Acknowledge their expertise or contribution history if they're a returning contributor
    3. Show that others share this concern (mention similar feedback count)
    4. Be warm and human, not corporate
    5. Make them feel their feedback is valuable and will be considered
    6. Keep response concise but personal (2-3 sentences max)
    
    Return JSON with: message, personalizedElements (array), similarFeedbackCount, confidence (0-1)
    `;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        message: result.message || "Thank you for your feedback!",
        personalizedElements: result.personalizedElements || [],
        similarFeedbackCount: result.similarFeedbackCount || similarFeedbackCount,
        confidence: Math.min(1, Math.max(0, result.confidence || 0.8))
      };
    } catch (error) {
      console.error('AI acknowledgment generation failed:', error);
      // Fallback response
      return {
        message: `Hi ${user?.firstName || feedback.userName || 'there'}! Thank you for sharing your thoughts about ${feedback.category}. ${similarFeedbackCount > 0 ? `We see ${similarFeedbackCount} others share similar concerns.` : ''} Your feedback is valuable to our team.`,
        personalizedElements: ['name_mention', 'category_reference'],
        similarFeedbackCount,
        confidence: 0.5
      };
    }
  }

  async detectPatterns(feedbackItems: Feedback[]): Promise<PatternDetectionResult> {
    if (feedbackItems.length === 0) {
      return {
        patterns: [],
        summary: "No feedback available for pattern analysis.",
        confidence: 0
      };
    }

    const feedbackText = feedbackItems.map(f => 
      `${f.title} | ${f.description} | Category: ${f.category} | Created: ${f.createdAt}`
    ).join('\n---\n');

    const prompt = `
    Analyze the following feedback data to identify patterns, trends, and emerging issues.
    
    Feedback data:
    ${feedbackText}
    
    Requirements:
    1. Identify trending topics (increasing frequency, emerging issues, declining problems)
    2. Categorize by urgency and business impact
    3. Identify affected user segments if possible
    4. Analyze sentiment trends
    5. Provide actionable insights
    
    Return JSON with:
    - patterns: array of objects with topic, trend, frequency, sentiment, urgency, affectedSegments, description
    - summary: overall analysis summary
    - confidence: 0-1 score
    `;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        patterns: result.patterns || [],
        summary: result.summary || "Pattern analysis completed.",
        confidence: Math.min(1, Math.max(0, result.confidence || 0.7))
      };
    } catch (error) {
      console.error('Pattern detection failed:', error);
      return {
        patterns: [],
        summary: "Pattern analysis temporarily unavailable.",
        confidence: 0
      };
    }
  }

  async performContextAnalysis(feedback: Feedback, relatedFeedback: Feedback[]): Promise<ContextAnalysisResult> {
    const relatedText = relatedFeedback.map(f => `${f.title}: ${f.description}`).join('\n');
    
    const prompt = `
    Perform deep context analysis for this feedback item and provide business intelligence.
    
    Primary feedback:
    Title: ${feedback.title}
    Description: ${feedback.description}
    Category: ${feedback.category}
    
    Related feedback (similar issues):
    ${relatedText}
    
    Requirements:
    1. Assess business impact (severity, affected users, revenue risk)
    2. Estimate implementation effort
    3. Provide actionable recommendations
    4. Identify root causes
    5. Find patterns with similar issues
    
    Return JSON with:
    - businessImpact: severity, affectedUsers, revenueRisk, implementationEffort
    - recommendations: array of strings
    - similarIssues: array of strings
    - rootCause: string
    - confidence: 0-1 score
    `;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        businessImpact: {
          severity: result.businessImpact?.severity || 'medium',
          affectedUsers: result.businessImpact?.affectedUsers || 0,
          revenueRisk: result.businessImpact?.revenueRisk || 0,
          implementationEffort: result.businessImpact?.implementationEffort || 'medium'
        },
        recommendations: result.recommendations || [],
        similarIssues: result.similarIssues || [],
        rootCause: result.rootCause || "Root cause analysis unavailable.",
        confidence: Math.min(1, Math.max(0, result.confidence || 0.8))
      };
    } catch (error) {
      console.error('Context analysis failed:', error);
      return {
        businessImpact: {
          severity: 'medium',
          affectedUsers: 1,
          revenueRisk: 0,
          implementationEffort: 'medium'
        },
        recommendations: ["Review and prioritize this feedback"],
        similarIssues: [],
        rootCause: "Analysis temporarily unavailable.",
        confidence: 0.3
      };
    }
  }

  async performDeepIntelligence(feedback: Feedback, businessContext?: any): Promise<DeepIntelligenceResult> {
    const prompt = `
    Perform comprehensive business intelligence analysis for this feedback with revenue impact calculations.
    
    Feedback:
    Title: ${feedback.title}
    Description: ${feedback.description}
    Category: ${feedback.category}
    
    Requirements:
    1. Calculate potential revenue impact and ROI
    2. Analyze competitive positioning implications
    3. Predict future trend directions
    4. Provide strategic recommendations
    5. Assess market demand and strategic value
    
    Return JSON with:
    - revenueImpact: potential, confidence, timeframe
    - roiAnalysis: investmentRequired, expectedReturn, paybackPeriod
    - competitiveIntelligence: marketDemand, competitorGaps, strategicValue
    - predictiveTrends: futureRequests, trendDirection
    - recommendations: array of strings
    - confidence: 0-1 score
    `;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        revenueImpact: {
          potential: result.revenueImpact?.potential || 0,
          confidence: Math.min(1, Math.max(0, result.revenueImpact?.confidence || 0.7)),
          timeframe: result.revenueImpact?.timeframe || "6-12 months"
        },
        roiAnalysis: {
          investmentRequired: result.roiAnalysis?.investmentRequired || 0,
          expectedReturn: result.roiAnalysis?.expectedReturn || 0,
          paybackPeriod: result.roiAnalysis?.paybackPeriod || "Unknown"
        },
        competitiveIntelligence: {
          marketDemand: result.competitiveIntelligence?.marketDemand || 'medium',
          competitorGaps: result.competitiveIntelligence?.competitorGaps || [],
          strategicValue: result.competitiveIntelligence?.strategicValue || 5
        },
        predictiveTrends: {
          futureRequests: result.predictiveTrends?.futureRequests || 0,
          trendDirection: result.predictiveTrends?.trendDirection || 'stable'
        },
        recommendations: result.recommendations || [],
        confidence: Math.min(1, Math.max(0, result.confidence || 0.8))
      };
    } catch (error) {
      console.error('Deep intelligence analysis failed:', error);
      return {
        revenueImpact: { potential: 0, confidence: 0.3, timeframe: "Unknown" },
        roiAnalysis: { investmentRequired: 0, expectedReturn: 0, paybackPeriod: "Unknown" },
        competitiveIntelligence: { marketDemand: 'medium', competitorGaps: [], strategicValue: 5 },
        predictiveTrends: { futureRequests: 0, trendDirection: 'stable' },
        recommendations: ["Deep analysis temporarily unavailable"],
        confidence: 0.3
      };
    }
  }

  async categorizeFeedback(title: string, description: string): Promise<{
    category: 'bug' | 'feature' | 'improvement' | 'question' | 'praise';
    sentiment: 'positive' | 'negative' | 'neutral';
    confidence: number;
  }> {
    const prompt = `
    Categorize this feedback and analyze its sentiment:
    
    Title: ${title}
    Description: ${description}
    
    Return JSON with:
    - category: one of "bug", "feature", "improvement", "question", "praise"
    - sentiment: one of "positive", "negative", "neutral"  
    - confidence: 0-1 score
    `;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        category: result.category || 'feature',
        sentiment: result.sentiment || 'neutral',
        confidence: Math.min(1, Math.max(0, result.confidence || 0.8))
      };
    } catch (error) {
      console.error('Feedback categorization failed:', error);
      return {
        category: 'feature',
        sentiment: 'neutral',
        confidence: 0.5
      };
    }
  }
}

export const aiService = new AIService();
