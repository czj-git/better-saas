import { desc, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import db from '@/server/db';
import { aiModel } from '@/server/db/schema';
import { encrypt, decrypt } from '@/server/lib/crypto';

export type AiModelRecord = typeof aiModel.$inferSelect;
export type AiModelInsert = typeof aiModel.$inferInsert;

export class ModelRepository {
  async create(data: { name: string; endpoint: string; apiKey: string; provider: 'openai' | 'anthropic' | 'custom'; userId: string }): Promise<AiModelRecord> {
    const encryptedKey = encrypt(data.apiKey);

    const [result] = await db
      .insert(aiModel)
      .values({
        id: uuidv4(),
        name: data.name,
        endpoint: data.endpoint,
        apiKey: encryptedKey,
        provider: data.provider,
        userId: data.userId,
      })
      .returning();

    if (!result) throw new Error('Failed to create AI model');
    return result;
  }

  async findById(id: string): Promise<AiModelRecord | null> {
    const [result] = await db.select().from(aiModel).where(eq(aiModel.id, id));
    return result || null;
  }

  async findByUserId(userId: string): Promise<AiModelRecord[]> {
    return db
      .select()
      .from(aiModel)
      .where(eq(aiModel.userId, userId))
      .orderBy(desc(aiModel.createdAt));
  }

  async findAll(): Promise<AiModelRecord[]> {
    return db.select().from(aiModel).orderBy(desc(aiModel.createdAt));
  }

  async update(id: string, data: { name?: string; endpoint?: string; apiKey?: string; provider?: 'openai' | 'anthropic' | 'custom' }): Promise<AiModelRecord | null> {
    const updateData: Partial<typeof aiModel.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (data.name !== undefined) updateData.name = data.name;
    if (data.endpoint !== undefined) updateData.endpoint = data.endpoint;
    if (data.apiKey !== undefined) updateData.apiKey = encrypt(data.apiKey);
    if (data.provider !== undefined) updateData.provider = data.provider;

    const [result] = await db.update(aiModel).set(updateData).where(eq(aiModel.id, id)).returning();
    return result || null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await db.delete(aiModel).where(eq(aiModel.id, id));
    return result.length > 0;
  }

  async belongsToUser(id: string, userId: string): Promise<boolean> {
    const model = await this.findById(id);
    return model?.userId === userId;
  }

  getDecryptedApiKey(model: AiModelRecord): string {
    return decrypt(model.apiKey);
  }
}

export const modelRepository = new ModelRepository();
