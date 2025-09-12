import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import type { User } from '@shared/schema';
import { storage } from '../storage';

const JWT_SECRET = process.env.SESSION_SECRET || 'fallback-secret-key';
const JWT_EXPIRES_IN = '7d';

export interface AuthRequest extends Request {
  user?: User;
  workspaceId?: string;
}

export interface JWTPayload {
  userId: string;
  email: string;
  workspaceId?: string;
}

export function generateToken(user: User, workspaceId?: string): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    workspaceId
  };
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
}

export async function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    res.status(401).json({ error: 'Access token required' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(403).json({ error: 'Invalid or expired token' });
    return;
  }

  try {
    const user = await storage.getUser(payload.userId);
    if (!user) {
      res.status(403).json({ error: 'User not found' });
      return;
    }

    req.user = user;
    req.workspaceId = payload.workspaceId;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
}

export async function requireWorkspaceAccess(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const workspaceId = req.params.workspaceId || req.workspaceId;
  if (!workspaceId) {
    res.status(400).json({ error: 'Workspace ID required' });
    return;
  }

  try {
    const userWorkspaces = await storage.getUserWorkspaces(req.user.id);
    const hasAccess = userWorkspaces.some(w => w.id === workspaceId);

    if (!hasAccess) {
      res.status(403).json({ error: 'Workspace access denied' });
      return;
    }

    req.workspaceId = workspaceId;
    next();
  } catch (error) {
    console.error('Workspace access check error:', error);
    res.status(500).json({ error: 'Access verification failed' });
  }
}

export function optionalAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    next();
    return;
  }

  const payload = verifyToken(token);
  if (payload) {
    storage.getUser(payload.userId)
      .then(user => {
        if (user) {
          req.user = user;
          req.workspaceId = payload.workspaceId;
        }
        next();
      })
      .catch(() => next());
  } else {
    next();
  }
}
