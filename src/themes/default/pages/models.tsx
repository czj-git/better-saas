'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useModels } from '@/hooks/use-models';
import type { ModelFormData, ModelListItem } from '@/server/actions/model-actions';
import { ModelForm } from '../blocks/model-form';
import { ModelList } from '../blocks/model-list';

export function ModelsPage() {
  const { models, isLoading, create, update, remove } = useModels();
  const [formOpen, setFormOpen] = useState(false);
  const [editModel, setEditModel] = useState<ModelListItem | null>(null);

  const handleSubmit = async (data: ModelFormData) => {
    if (editModel) {
      await update(editModel.id, data);
    } else {
      await create(data);
    }
  };

  const handleEdit = (model: ModelListItem) => {
    setEditModel(model);
    setFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    await remove(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-2xl">AI Models</h1>
          <p className="text-muted-foreground">Manage your AI model configurations</p>
        </div>
        <Button
          onClick={() => {
            setEditModel(null);
            setFormOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Model
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configured Models</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="py-4 text-center text-muted-foreground">Loading models...</p>
          ) : (
            <ModelList models={models} onEdit={handleEdit} onDelete={handleDelete} />
          )}
        </CardContent>
      </Card>

      <ModelForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={handleSubmit}
        editModel={editModel}
      />
    </div>
  );
}
