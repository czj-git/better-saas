import { desc, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import db from '@/server/db';
import { chatConversation } from '@/server/db/schema';

export type ChatConversationRecord = typeof chatConversation.$inferSelect;

export class ConversationRepository {
  async create(data: { title?: string; modelId: string; userId: string }): Promise<ChatConversationRecord> {
    const [result] = await db
      .insert(chatConversation)
      .values({
        id: uuidv4(),
        title: data.title || 'New Chat',
        modelId: data.modelId,
        userId: data.userId,
      })
      .returning();

    if (!result) throw new Error('Failed to create conversation');
    return result;
  }

  async findById(id: string): Promise<ChatConversationRecord | null> {
    const [result] = await db.select().from(chatConversation).where(eq(chatConversation.id, id));
    return result || null;
  }

  async findByUserId(userId: string): Promise<ChatConversationRecord[]> {
    return db
      .select()
      .from(chatConversation)
      .where(eq(chatConversation.userId, userId))
      .orderBy(desc(chatConversation.updatedAt));
  }

  async updateTitle(id: string, title: string): Promise<ChatConversationRecord | null> {
    const [result] = await db
      .update(chatConversation)
      .set({ title, updatedAt: new Date() })
      .where(eq(chatConversation.id, id))
      .returning();
    return result || null;
  }

  async updateTimestamp(id: string): Promise<void> {
    await db
      .update(chatConversation)
      .set({ updatedAt: new Date() })
      .where(eq(chatConversation.id, id));
  }

  async delete(id: string): Promise<boolean> {
    const result = await db.delete(chatConversation).where(eq(chatConversation.id, id));
    return result.length > 0;
  }

  async belongsToUser(id: string, userId: string): Promise<boolean> {
    const conversation = await this.findById(id);
    return conversation?.userId === userId;
  }
}

export const conversationRepository = new ConversationRepository();
