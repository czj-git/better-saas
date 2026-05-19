'use client';

import { MessageSquarePlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ModelListItem } from '@/server/actions/model-actions';
import type { ConversationListItem } from '@/server/actions/chat-actions';

interface ChatSidebarProps {
  models: ModelListItem[];
  conversations: ConversationListItem[];
  activeConversationId: string | null;
  selectedModelId: string | null;
  onSelectModel: (modelId: string) => void;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
}

export function ChatSidebar({
  models,
  conversations,
  activeConversationId,
  selectedModelId,
  onSelectModel,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
}: ChatSidebarProps) {
  return (
    <div className="flex h-full w-64 flex-col border-r">
      <div className="space-y-3 p-4">
        <Select value={selectedModelId || ''} onValueChange={onSelectModel}>
          <SelectTrigger>
            <SelectValue placeholder="Select a model..." />
          </SelectTrigger>
          <SelectContent>
            {models.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name} <span className="text-muted-foreground">({m.provider})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          className="w-full"
          onClick={onNewConversation}
          disabled={!selectedModelId}
        >
          <MessageSquarePlus className="mr-2 h-4 w-4" />
          New Chat
        </Button>
      </div>
      <ScrollArea className="flex-1 px-4">
        <div className="space-y-1">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className={cn(
                'group flex items-center rounded-md px-2 py-1.5 text-sm cursor-pointer hover:bg-accent',
                conv.id === activeConversationId && 'bg-accent'
              )}
              onClick={() => onSelectConversation(conv.id)}
            >
              <span className="flex-1 truncate">{conv.title}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 opacity-0 group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteConversation(conv.id);
                }}
              >
                <Trash2 className="h-3 w-3 text-muted-foreground" />
              </Button>
            </div>
          ))}
          {conversations.length === 0 && (
            <p className="text-center text-muted-foreground text-sm py-4">
              No conversations yet.
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
