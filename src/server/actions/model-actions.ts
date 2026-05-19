'use server';

import { revalidatePath } from 'next/cache';
import { getServerSession } from '@/lib/auth/server-session';
import { getUserAdminStatus } from '@/server/actions/auth-actions';
import { getErrorMessage } from '@/server/actions/error-messages';
import { modelRepository, type AiModelRecord } from '@/server/db/repositories';

export interface ModelFormData {
  name: string;
  endpoint: string;
  apiKey: string;
  provider: 'openai' | 'anthropic' | 'custom';
}

export interface ModelListItem {
  id: string;
  name: string;
  endpoint: string;
  provider: string;
  createdAt: Date;
}

export function toModelListItem(m: AiModelRecord): ModelListItem {
  return {
    id: m.id,
    name: m.name,
    endpoint: m.endpoint,
    provider: m.provider,
    createdAt: m.createdAt,
  };
}

async function requireAdmin() {
  const session = await getServerSession();
  if (!session?.user) throw new Error(await getErrorMessage('unauthorizedAccess'));
  const isAdmin = await getUserAdminStatus();
  if (!isAdmin) throw new Error(await getErrorMessage('adminAccessRequired'));
  return session;
}

export async function getModels(): Promise<ModelListItem[]> {
  await requireAdmin();
  const models = await modelRepository.findAll();
  return models.map(toModelListItem);
}

export async function createModel(data: ModelFormData): Promise<ModelListItem> {
  const session = await requireAdmin();

  const model = await modelRepository.create({
    name: data.name,
    endpoint: data.endpoint,
    apiKey: data.apiKey,
    provider: data.provider,
    userId: session.user.id,
  });

  revalidatePath('/settings/models');
  return toModelListItem(model);
}

export async function updateModel(id: string, data: Partial<ModelFormData>): Promise<ModelListItem | null> {
  await requireAdmin();

  const model = await modelRepository.update(id, {
    name: data.name,
    endpoint: data.endpoint,
    apiKey: data.apiKey,
    provider: data.provider,
  });

  if (!model) throw new Error('Model not found');

  revalidatePath('/settings/models');
  return toModelListItem(model);
}

export async function deleteModel(id: string): Promise<boolean> {
  await requireAdmin();

  const success = await modelRepository.delete(id);
  revalidatePath('/settings/models');
  return success;
}
