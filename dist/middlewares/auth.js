import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../auth.js';
export const requireAuth = (...allowedRoles) => {
    return async (req, res, next) => {
        try {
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
            const role = (session.user.role ??
                'customer');
            const isActive = session.user.isActive ?? true;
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
        }
        catch {
            res.status(401).json({
                success: false,
                message: 'Unauthorized: Session verification failed',
            });
        }
    };
};
