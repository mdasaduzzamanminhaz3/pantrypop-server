import { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { getAuth } from '../auth.js';

export type UserRole = 'customer' | 'store_manager' | 'admin';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: UserRole;
        isActive: boolean;
      };
    }
  }
}

export const requireAuth = (...allowedRoles: UserRole[]) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const auth = await getAuth();
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });

      if (!session?.user) {
        res.status(401).json({
          success: false,
          message: 'Unauthorized: Please login first',
        });
        return;
      }

      const role = ((session.user as { role?: string }).role ??
        'customer') as UserRole;
      const isActive =
        (session.user as { isActive?: boolean }).isActive ?? true;

      if (!isActive) {
        res.status(403).json({
          success: false,
          message: 'Forbidden: Your account has been deactivated by admin',
        });
        return;
      }

      req.user = {
        id: session.user.id,
        email: session.user.email,
        role,
        isActive,
      };

      if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
        res.status(403).json({
          success: false,
          message: 'Forbidden: Insufficient role permissions',
        });
        return;
      }

      next();
    } catch {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: Session verification failed',
      });
    }
  };
};
