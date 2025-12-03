export interface Workflow {
  id: string;
  name: string;
  description: string;
  url: string;
  type: 'text' | 'image' | 'dual-image';
}

export interface WebhookResponse {
  [key: string]: any;
}

export interface GenerationParams {
  prompt: string;
  variations: number;
  workflow: Workflow;
  image?: File;
  templateImage?: File;
}

export interface GenerationFormProps {
  onSubmit: (params: GenerationParams) => void;
  isLoading: boolean;
  onWorkflowChange?: (workflowId: string) => void;
  stagedImage?: File | null;
}

export interface ResponseViewerProps {
  response: WebhookResponse | null;
  isLoading: boolean;
  prompt?: string;
  onUseImage?: (url: string) => void;
}