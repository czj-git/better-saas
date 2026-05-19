import { asc, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import db from '@/server/db';
import { chatMessage } from '@/server/db/schema';

export type ChatMessageRecord = typeof chatMessage.$inferSelect;

export class MessageRepository {
  async create(data: { conversationId: string; role: 'user' | 'assistant'; content: string }): Promise<ChatMessageRecord> {
    const [result] = await db
      .insert(chatMessage)
      .values({
        id: uuidv4(),
        conversationId: data.conversationId,
        role: data.role,
        content: data.content,
      })
      .returning();

    if (!result) throw new Error('Failed to create message');
    return result;
  }

  async findByConversationId(conversationId: string): Promise<ChatMessageRecord[]> {
    return db
      .select()
      .from(chatMessage)
      .where(eq(chatMessage.conversationId, conversationId))
      .orderBy(asc(chatMessage.createdAt));
  }

  async deleteByConversationId(conversationId: string): Promise<void> {
    await db.delete(chatMessage).where(eq(chatMessage.conversationId, conversationId));
  }
}

export const messageRepository = new MessageRepository();
