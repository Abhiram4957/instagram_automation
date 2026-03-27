import { useEffect, useState } from 'react';

import { io } from 'socket.io-client';

import { apiRequest, SOCKET_BASE_URL } from '../api/client';
import { useAppAuth } from '../providers/auth-context';
import { formatDateTime } from '../utils/date';

const mergeMessage = (messages, incoming) => {
  if (messages.some((message) => message._id === incoming._id)) {
    return messages;
  }

  return [...messages, incoming].sort(
    (left, right) => new Date(left.createdAt) - new Date(right.createdAt),
  );
};

export function MessagingPanel({ projectId }) {
  const auth = useAppAuth();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let socket;

    const loadMessages = async () => {
      if (!projectId) {
        setMessages([]);
        return;
      }

      try {
        const data = await apiRequest(`/messages?projectId=${projectId}`, {}, auth);
        setMessages(data);
      } catch (requestError) {
        setError(requestError.message);
      }
    };

    loadMessages();

    if (!projectId) {
      return undefined;
    }

    socket = io(SOCKET_BASE_URL, {
      transports: ['websocket'],
      auth: {
        userId: auth.user?.id,
        role: auth.user?.role,
      },
    });

    socket.emit('project:join', projectId);
    socket.on('message:new', (incoming) => {
      setMessages((current) => mergeMessage(current, incoming));
    });

    return () => {
      socket.emit('project:leave', projectId);
      socket.disconnect();
    };
  }, [projectId, auth]);

  const handleSend = async (event) => {
    event.preventDefault();
    if (!draft.trim() || !projectId) {
      return;
    }

    try {
      setIsSending(true);
      setError('');
      const created = await apiRequest(
        '/messages',
        {
          method: 'POST',
          body: {
            projectId,
            body: draft.trim(),
            recipientRole: 'editor',
          },
        },
        auth,
      );
      setMessages((current) => mergeMessage(current, created));
      setDraft('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="panel flex h-full flex-col">
      <div>
        <p className="field-label">Realtime Collaboration</p>
        <h3 className="mt-2 font-display text-2xl text-ink">PM ↔ Editor Messages</h3>
      </div>

      <div className="mt-5 flex-1 space-y-3 overflow-auto pr-1">
        {messages.length ? (
          messages.map((message) => {
            const isCurrentUser = message.sender?.id === auth.user?.id;

            return (
              <div
                key={message._id}
                className={[
                  'rounded-3xl px-4 py-3 text-sm',
                  isCurrentUser
                    ? 'ml-10 bg-ink text-paper'
                    : 'mr-10 border border-slate/10 bg-paper/60 text-slate',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-[0.16em] opacity-70">
                  <span>{message.sender?.name || 'Teammate'}</span>
                  <span>{formatDateTime(message.createdAt)}</span>
                </div>
                <p className="mt-2 leading-6">{message.body}</p>
              </div>
            );
          })
        ) : (
          <div className="rounded-3xl border border-dashed border-slate/15 bg-paper/40 px-4 py-6 text-sm text-slate/60">
            Messages will appear here once the project manager or editor starts a conversation.
          </div>
        )}
      </div>

      <form className="mt-5 space-y-3" onSubmit={handleSend}>
        <textarea
          className="field-input min-h-28 resize-none"
          onChange={(event) => setDraft(event.target.value)}
          placeholder={
            projectId
              ? 'Ask the editor for a media update, revision, or final export link.'
              : 'Select a project to start messaging.'
          }
          value={draft}
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-coral">{error}</p>
          <button
            className="primary-button disabled:cursor-not-allowed disabled:opacity-60"
            disabled={!projectId || !draft.trim() || isSending}
            type="submit"
          >
            {isSending ? 'Sending...' : 'Send Message'}
          </button>
        </div>
      </form>
    </div>
  );
}
