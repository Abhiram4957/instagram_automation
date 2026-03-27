import { Project } from '../models/Project.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const buildProjectScope = (user) => {
  if (user.role === 'admin') {
    return {};
  }

  return {
    $or: [{ ownerId: user.id }, { 'members.userId': user.id }],
  };
};

export const listProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find(buildProjectScope(req.currentUser)).sort({ updatedAt: -1 });
  res.json({ data: projects });
});

export const createProject = asyncHandler(async (req, res) => {
  const project = await Project.create({
    name: req.body.name,
    description: req.body.description || '',
    instagramHandle: req.body.instagramHandle || '',
    instagramBusinessAccountId: req.body.instagramBusinessAccountId || '',
    timezone: req.body.timezone || 'Asia/Kolkata',
    ownerId: req.currentUser.id,
    ownerName: req.currentUser.name,
    members: req.body.members || [],
    settings: req.body.settings || {},
  });

  res.status(201).json({ data: project });
});

export const getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.projectId);
  res.json({ data: project });
});

export const updateProject = asyncHandler(async (req, res) => {
  const updates = {};
  const allowedFields = [
    'name',
    'description',
    'instagramHandle',
    'instagramBusinessAccountId',
    'timezone',
    'members',
    'settings',
    'status',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const project = await Project.findByIdAndUpdate(
    req.params.projectId,
    { $set: updates },
    { new: true },
  );

  res.json({ data: project });
});
