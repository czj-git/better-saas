'use client';

import { useCallback, useRef, useState } from 'react';
import useSWR from 'swr';
import {
  getConversations,
  createConversation,
  deleteConversation,
  getMessages,
  getAvailableModels,
  type ConversationListItem,
  type MessageItem,
} from '@/server/actions/chat-actions';
import type { ModelListItem } from '@/server/actions/model-actions';

export function useChat() {
  const { data: models = [] } = useSWR('available-models', getAvailableModels, {
    revalidateOnFocus: false,
    dedupingInterval: 30000,
  });

  const {
    data: conversations = [],
    mutate: mutateConversations,
    isLoading: conversationsLoading,
  } = useSWR('chat-conversations', getConversations, {
    revalidateOnFocus: false,
    dedupingInterval: 5000,
  });

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const isStreaming = streamingContent !== '';

  const loadMessages = useCallback(async (conversationId: string) => {
    setMessagesLoading(true);
    try {
      const msgs = await getMessages(conversationId);
      setMessages(msgs);
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  const selectConversation = useCallback(
    async (id: string) => {
      setActiveConversationId(id);
      setStreamingContent('');
      abortRef.current?.abort();
      await loadMessages(id);
    },
    [loadMessages]
  );

  const newConversation = useCallback(
    async (modelId: string, title?: string) => {
      const conv = await createConversation(modelId, title);
      await mutateConversations();
      await selectConversation(conv.id);
      return conv;
    },
    [mutateConversations, selectConversation]
  );

  const removeConversation = useCallback(
    async (id: string) => {
      await deleteConversation(id);
      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([]);
      }
      await mutateConversations();
    },
    [activeConversationId, mutateConversations]
  );

  const sendMessage = useCallback(
    async (content: string) => {
      if (!activeConversationId || !content.trim() || isStreaming) return;

      const userMsg: MessageItem = {
        id: `temp-${Date.now()}`,
        conversationId: activeConversationId,
        role: 'user',
        content,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setStreamingContent('');

      const abort = new AbortController();
      abortRef.current = abort;

      try {
        const response = await fetch('/api/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId: activeConversationId,
            message: content,
          }),
          signal: abort.signal,
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || 'Stream request failed');
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error('No response stream');

        const decoder = new TextDecoder();
        let fullContent = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') continue;
              fullContent += data;
              setStreamingContent(fullContent);
            }
          }
        }

        await Promise.all([loadMessages(activeConversationId), mutateConversations()]);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        console.error('Chat stream error:', err);
      } finally {
        setStreamingContent('');
        abortRef.current = null;
      }
    },
    [activeConversationId, isStreaming, loadMessages, mutateConversations]
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    setStreamingContent('');
  }, []);

  return {
    models,
    conversations,
    conversationsLoading,
    activeConversationId,
    messages,
    messagesLoading,
    streamingContent,
    isStreaming,
    selectConversation,
    newConversation,
    removeConversation,
    sendMessage,
    stopStreaming,
    refreshConversations: () => mutateConversations(),
  };
}
