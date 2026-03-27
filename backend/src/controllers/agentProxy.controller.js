import { runAgentAction } from '../services/agent.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAgentHealth = asyncHandler(async (_req, res) => {
  res.json({
    data: {
      status: 'ok',
      service: 'agent-proxy',
    },
  });
});

export const proxyAgentAction = asyncHandler(async (req, res) => {
  const result = await runAgentAction(req.params.action, req.body);
  res.json({ data: result });
});
