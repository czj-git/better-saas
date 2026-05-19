'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { ModelListItem } from '@/server/actions/model-actions';

interface ModelListProps {
  models: ModelListItem[];
  onEdit: (model: ModelListItem) => void;
  onDelete: (id: string) => void;
}

export function ModelList({ models, onEdit, onDelete }: ModelListProps) {
  if (models.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        No models configured. Add your first AI model above.
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Provider</TableHead>
          <TableHead>Endpoint</TableHead>
          <TableHead className="w-[120px]">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {models.map((model) => (
          <TableRow key={model.id}>
            <TableCell className="font-medium">{model.name}</TableCell>
            <TableCell className="capitalize">{model.provider}</TableCell>
            <TableCell className="max-w-[300px] truncate font-mono text-sm">
              {model.endpoint}
            </TableCell>
            <TableCell className="flex gap-2">
              <Button variant="ghost" size="icon" onClick={() => onEdit(model)}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDelete(model.id)}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
