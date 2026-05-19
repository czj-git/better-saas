'use server';

import { revalidatePath } from 'next/cache';
import { getServerSession } from '@/lib/auth/server-session';
import { getErrorMessage } from '@/server/actions/error-messages';
import { toModelListItem, type ModelListItem } from '@/server/actions/model-actions';
import {
  conversationRepository,
  messageRepository,
  modelRepository,
} from '@/server/db/repositories';

export interface ConversationListItem {
  id: string;
  title: string;
  modelId: string;
  modelName?: string;
  updatedAt: Date;
}

export interface MessageItem {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
}

async function requireAuth() {
  const session = await getServerSession();
  if (!session?.user) throw new Error(await getErrorMessage('unauthorizedAccess'));
  return session;
}

export async function getConversations(): Promise<ConversationListItem[]> {
  const session = await requireAuth();
  const conversations = await conversationRepository.findByUserId(session.user.id);
  return conversations.map((c) => ({
    id: c.id,
    title: c.title,
    modelId: c.modelId,
    updatedAt: c.updatedAt,
  }));
}

export async function createConversation(modelId: string, title?: string): Promise<ConversationListItem> {
  const session = await requireAuth();
  const conversation = await conversationRepository.create({
    title,
    modelId,
    userId: session.user.id,
  });

  return {
    id: conversation.id,
    title: conversation.title,
    modelId: conversation.modelId,
    updatedAt: conversation.updatedAt,
  };
}

export async function deleteConversation(id: string): Promise<boolean> {
  const session = await requireAuth();

  const conversation = await conversationRepository.findById(id);
  if (!conversation || conversation.userId !== session.user.id) {
    throw new Error('Conversation not found');
  }

  await messageRepository.deleteByConversationId(id);
  const success = await conversationRepository.delete(id);
  revalidatePath('/chat');
  return success;
}

export async function getMessages(conversationId: string): Promise<MessageItem[]> {
  const session = await requireAuth();

  const conversation = await conversationRepository.findById(conversationId);
  if (!conversation || conversation.userId !== session.user.id) {
    throw new Error('Conversation not found');
  }

  const messages = await messageRepository.findByConversationId(conversationId);
  return messages.map((m) => ({
    id: m.id,
    conversationId: m.conversationId,
    role: m.role as 'user' | 'assistant',
    content: m.content,
    createdAt: m.createdAt,
  }));
}

export async function getAvailableModels(): Promise<ModelListItem[]> {
  await requireAuth();
  const models = await modelRepository.findAll();
  return models.map(toModelListItem);
}
