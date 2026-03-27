import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/client';

const buildMessageId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const unwrapAgentPayload = (response) => response?.data?.data || response?.data || response || {};

const buildAssistantReply = (action, payload) => {
  if (action === 'generate-script') {
    return `${payload.title || 'Your draft'} is ready. ${payload.script?.hook || 'The script has been generated.'}`;
  }

  if (action === 'analyze-trends') {
    return payload.summary || 'Trend analysis is ready.';
  }

  if (action === 'schedule-optimize') {
    return `Best posting window locked: ${payload.recommendedLabel || 'recommended slot'}.`;
  }

  if (action === 'suggest-improvements') {
    return payload.improvementSuggestions?.summary || payload.summary || 'Quality suggestions are ready.';
  }

  return 'The action completed successfully.';
};

export function useContentStudio(auth, selectedProjectId) {
  const [projects, setProjects] = useState([]);
  const [contentItems, setContentItems] = useState([]);
  const [selectedContentId, setSelectedContentId] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    { id: 'welcome', role: 'assistant', label: 'AI Operator', content: 'Choose a project and tell me what reel you want to create.' }
  ]);
  const [busyAction, setBusyAction] = useState('');
  const [trendInsight, setTrendInsight] = useState(null);
  const [notice, setNotice] = useState('');

  const selectedProject = projects.find(p => p._id === selectedProjectId) || null;
  const selectedContent = contentItems.find(i => i._id === selectedContentId) || null;

  const appendChatMessage = useCallback((message) => {
    setChatMessages(current => [
      ...current,
      { id: buildMessageId(), ...message }
    ]);
  }, []);

  const syncContentItem = useCallback((updatedItem) => {
    setContentItems(current => {
      const exists = current.some(i => i._id === updatedItem._id);
      const nextItems = exists
        ? current.map(i => i._id === updatedItem._id ? updatedItem : i)
        : [updatedItem, ...current];

      return [...nextItems].sort(
        (left, right) => new Date(right.updatedAt || 0) - new Date(left.updatedAt || 0),
      );
    });
  }, []);

  const loadContent = useCallback(async (projectId) => {
    if (!projectId) return;
    const data = await apiRequest(`/content?projectId=${projectId}`, {}, auth);
    setContentItems(data);
    setSelectedContentId(prev => data.some(i => i._id === prev) ? prev : data[0]?._id || '');
  }, [auth]);

  const loadLog = useCallback(async (contentId) => {
    if (!contentId) return;
    const data = await apiRequest(`/logs/${contentId}`, {}, auth);
    setSelectedLog(data);
  }, [auth]);

  useEffect(() => {
    const init = async () => {
      const data = await apiRequest('/projects', {}, auth);
      setProjects(data);
    };
    init();
  }, [auth]);

  useEffect(() => {
    if (selectedProjectId) {
      loadContent(selectedProjectId);
    }
  }, [selectedProjectId, loadContent]);

  useEffect(() => {
    if (selectedContentId) {
      loadLog(selectedContentId);
    } else {
      setSelectedLog(null);
    }
  }, [selectedContentId, loadLog]);

  const runAction = async ({ action, prompt }) => {
    if (!selectedProject) {
      setNotice('Select project first');
      return;
    }

    if (['schedule-optimize', 'suggest-improvements'].includes(action) && !selectedContent) {
      setNotice('Select a draft first');
      return;
    }

    try {
      setBusyAction(action);
      setNotice('');
      appendChatMessage({
        role: 'user',
        label: action.replace('-', ' '),
        content:
          prompt ||
          (action === 'schedule-optimize'
            ? 'Optimize the posting time for this draft.'
            : action === 'suggest-improvements'
              ? 'Review this draft and suggest improvements.'
              : 'Execute...'),
      });

      if (action === 'generate-script') {
        const response = await apiRequest(`/agent-proxy/${action}`, {
          method: 'POST',
          body: {
            action,
            prompt,
            project: selectedProject,
            projectId: selectedProjectId,
          }
        }, auth);
        const agentPayload = unwrapAgentPayload(response);
        const created = await apiRequest('/content', {
          method: 'POST',
          body: {
            projectId: selectedProjectId,
            title: agentPayload.title || `${selectedProject.name} Reel Script`,
            prompt: prompt || '',
            scriptJson: agentPayload,
            recommendedPostTime: agentPayload.post_optimization?.best_post_time || '',
            lastAgentAction: action
          }
        }, auth);
        syncContentItem(created);
        setSelectedContentId(created._id);
        await loadLog(created._id);
        appendChatMessage({
          role: 'assistant',
          label: 'AI Operator',
          content: buildAssistantReply(action, agentPayload)
        });
        return;
      }

      if (action === 'analyze-trends') {
        const response = await apiRequest(`/agent-proxy/${action}`, {
          method: 'POST',
          body: {
            action,
            prompt,
            project: selectedProject,
            projectId: selectedProjectId,
          }
        }, auth);
        const agentPayload = unwrapAgentPayload(response);
        setTrendInsight(agentPayload);
        appendChatMessage({
          role: 'assistant',
          label: 'AI Operator',
          content: buildAssistantReply(action, agentPayload)
        });
        return;
      }

      if (action === 'schedule-optimize') {
        const schedule = await apiRequest('/schedule', {
          method: 'POST',
          body: {
            projectId: selectedProjectId,
            contentItemId: selectedContent._id,
            optimizeWithAI: true,
            manualOverride: false,
          }
        }, auth);

        await loadContent(selectedProjectId);
        await loadLog(selectedContent._id);
        appendChatMessage({
          role: 'assistant',
          label: 'AI Operator',
          content: buildAssistantReply(action, schedule)
        });
        return;
      }

      if (action === 'suggest-improvements') {
        const updatedItem = await apiRequest(`/content/${selectedContent._id}/improvements`, {
          method: 'POST',
          body: {
            mediaUrl: (prompt || selectedContent.finalMediaUrl || '').trim(),
          }
        }, auth);

        syncContentItem(updatedItem);
        await loadLog(selectedContent._id);
        appendChatMessage({
          role: 'assistant',
          label: 'AI Operator',
          content: buildAssistantReply(action, updatedItem)
        });
      }
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyAction('');
    }
  };

  return {
    projects,
    selectedProject,
    contentItems,
    selectedContent,
    selectedContentId,
    setSelectedContentId,
    chatMessages,
    busyAction,
    trendInsight,
    notice,
    selectedLog,
    runAction,
    setProjects,
    setContentItems,
    setTrendInsight,
    setNotice,
    loadContent,
    loadLog,
    syncContentItem
  };
}
