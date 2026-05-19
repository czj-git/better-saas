'use client';

import { useState } from 'react';
import { useChat } from '@/hooks/use-chat';
import { ChatInput } from '../blocks/chat-input';
import { ChatMessages } from '../blocks/chat-messages';
import { ChatSidebar } from '../blocks/chat-sidebar';

export function ChatPage() {
  const {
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
  } = useChat();

  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);

  const handleNewConversation = async () => {
    if (!selectedModelId) return;
    await newConversation(selectedModelId);
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] -m-6">
      <ChatSidebar
        models={models}
        conversations={conversations}
        activeConversationId={activeConversationId}
        selectedModelId={selectedModelId}
        onSelectModel={setSelectedModelId}
        onSelectConversation={selectConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={removeConversation}
      />
      <div className="flex flex-1 flex-col">
        <ChatMessages
          messages={messages}
          streamingContent={streamingContent}
          isStreaming={isStreaming}
          isLoading={messagesLoading}
        />
        <ChatInput
          onSend={sendMessage}
          onStop={stopStreaming}
          isStreaming={isStreaming}
          disabled={!activeConversationId || conversationsLoading}
        />
      </div>
    </div>
  );
}
