import { clerkMiddleware, getAuth } from '@clerk/express';

import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const normalizeRole = (role) => {
  if (!role) {
    return 'project_manager';
  }

  return String(role).trim().toLowerCase().replace(/\s+/g, '_');
};

const resolveRoleFromClaims = (auth) => {
  const claimCandidates = [
    auth?.sessionClaims?.metadata,
    auth?.sessionClaims?.publicMetadata,
    auth?.sessionClaims?.public_metadata,
    auth?.sessionClaims?.unsafeMetadata,
    auth?.sessionClaims?.unsafe_metadata,
  ];

  for (const claims of claimCandidates) {
    if (claims?.role) {
      return normalizeRole(claims.role);
    }
  }

  return null;
};

const resolveName = (auth, headers) => {
  const clerkName =
    auth?.sessionClaims?.name ||
    auth?.sessionClaims?.full_name ||
    auth?.sessionClaims?.first_name ||
    auth?.sessionClaims?.given_name;

  return clerkName || headers['x-demo-user-name'] || headers['x-user-name'] || 'Project Manager';
};

export const clerkAuthMiddleware = env.hasClerk
  ? clerkMiddleware({
      publishableKey: env.clerkPublishableKey,
      secretKey: env.clerkSecretKey,
    })
  : (_req, _res, next) => next();

export const attachCurrentUser = (req, _res, next) => {
  const auth = env.hasClerk ? getAuth(req) : null;
  const demoUserId = req.headers['x-demo-user-id'] || req.headers['x-user-id'] || 'demo-pm';
  const demoRole = req.headers['x-demo-role'] || req.headers['x-user-role'] || 'project_manager';

  const userId = auth?.userId || (env.allowDevAuth ? String(demoUserId) : '');
  const role = resolveRoleFromClaims(auth) || (env.allowDevAuth ? demoRole : '');

  if (!userId) {
    return next(new AppError(401, 'Authentication is required.'));
  }

  req.currentUser = {
    id: String(userId),
    role: normalizeRole(role),
    name: resolveName(auth, req.headers),
  };

  return next();
};

export const requireRole = (roles) => (req, _res, next) => {
  if (!roles.includes(req.currentUser.role)) {
    return next(new AppError(403, 'You do not have permission to perform this action.'));
  }

  return next();
};
