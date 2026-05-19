'use client';

import useSWR from 'swr';
import {
  getModels,
  createModel,
  updateModel,
  deleteModel,
  type ModelFormData,
  type ModelListItem,
} from '@/server/actions/model-actions';

const modelsFetcher = async (): Promise<ModelListItem[]> => {
  return await getModels();
};

export function useModels() {
  const { data, error, isLoading, mutate } = useSWR('ai-models', modelsFetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    dedupingInterval: 5000,
  });

  return {
    models: data ?? [],
    error,
    isLoading,
    create: async (formData: ModelFormData) => {
      const result = await createModel(formData);
      await mutate();
      return result;
    },
    update: async (id: string, formData: Partial<ModelFormData>) => {
      const result = await updateModel(id, formData);
      await mutate();
      return result;
    },
    remove: async (id: string) => {
      const result = await deleteModel(id);
      await mutate();
      return result;
    },
    refresh: () => mutate(),
  };
}
