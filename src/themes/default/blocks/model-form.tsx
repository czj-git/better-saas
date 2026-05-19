'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ModelListItem, ModelFormData } from '@/server/actions/model-actions';

interface ModelFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: ModelFormData) => Promise<void>;
  editModel?: ModelListItem | null;
}

export function ModelForm({ open, onOpenChange, onSubmit, editModel }: ModelFormProps) {
  const [name, setName] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [provider, setProvider] = useState<'openai' | 'anthropic' | 'custom'>('openai');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editModel) {
      setName(editModel.name);
      setEndpoint(editModel.endpoint);
      setApiKey('');
      setProvider(editModel.provider as 'openai' | 'anthropic' | 'custom');
    } else {
      setName('');
      setEndpoint('');
      setApiKey('');
      setProvider('openai');
    }
  }, [editModel, open]);

  const isSubmitDisabled = submitting || !name.trim() || !endpoint.trim() || (!editModel && !apiKey.trim());

  const handleSubmit = async () => {
    if (isSubmitDisabled) return;
    setSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), endpoint: endpoint.trim(), apiKey: apiKey.trim(), provider });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editModel ? 'Edit Model' : 'Add Model'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="gpt-4o"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="provider">Provider</Label>
            <Select value={provider} onValueChange={(v) => setProvider(v as typeof provider)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="openai">OpenAI</SelectItem>
                <SelectItem value="anthropic">Anthropic</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="endpoint">Endpoint URL</Label>
            <Input
              id="endpoint"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder="https://api.openai.com/v1/chat/completions"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key</Label>
            <Input
              id="apiKey"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={editModel ? '(leave blank to keep existing)' : 'sk-...'}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitDisabled}>
            {submitting ? 'Saving...' : editModel ? 'Update' : 'Add'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
