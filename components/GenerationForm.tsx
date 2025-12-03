import React, { useState, useEffect } from 'react';
import { Sparkles, Loader2, Layers, Type, Settings2, Image as ImageIcon, FileJson, Stamp, Wand2, ClipboardList, PenTool, MessageSquareText, Wand, Camera, Armchair } from 'lucide-react';
import { GenerationParams, Workflow } from '../types';
import { FileUploader } from './FileUploader';

interface GenerationFormProps {
  onSubmit: (params: GenerationParams) => void;
  isLoading: boolean;
  onWorkflowChange?: (workflowId: string) => void;
  stagedImage?: File | null;
}

const WORKFLOWS: Workflow[] = [
  {
    id: 'ai-chatbot',
    name: 'AI Chatbot Agent',
    description: 'Chat with our AI assistant for ideas and help.',
    url: '',
    type: 'text' // Dummy type, handled separately
  },
  {
    id: 'product-gen',
    name: 'Product Generator',
    description: 'Generate new product designs from text descriptions.',
    url: 'https://c3d.app.n8n.cloud/webhook/8a3e42c5-1e7d-461f-94a6-4db0dae0c99b',
    type: 'text'
  },
  {
    id: 'image-remix',
    name: 'Image Restyler',
    description: 'Upload an image and describe how you want to change it.',
    url: 'https://c3d.app.n8n.cloud/webhook/24316d9d-19bd-466a-b863-af23140b2924',
    type: 'image'
  },
  {
    id: 'ai-photo-studio',
    name: 'AI Photo Studio',
    description: 'Generate professional product photography scenes.',
    url: 'https://c3d.app.n8n.cloud/webhook/19af1a49-479a-4cc5-9041-9003ce86eba7',
    type: 'image'
  },
  {
    id: 'lifestyle-creative',
    name: 'Lifestyle Creative',
    description: 'Place your product in a realistic lifestyle setting.',
    url: 'https://c3d.app.n8n.cloud/webhook/6c8eec00-9203-4aac-9dfd-d91c343cd4ea',
    type: 'image'
  },
  {
    id: 'tech-pack-gen',
    name: 'Tech Pack Generator',
    description: 'Generate technical specs and BOM from a design image.',
    url: 'https://c3d.app.n8n.cloud/webhook/06dca83d-62f6-42d8-9fbf-e3d7a86fb83f',
    type: 'image'
  },
  {
    id: 'image-to-svg',
    name: 'Image to Vector SVG',
    description: 'Convert raster images to scalable vector graphics.',
    url: 'https://c3d.app.n8n.cloud/webhook/57a9fd68-5b10-492b-aae5-e0d5119176dc',
    type: 'image'
  },
  {
    id: 'logo-to-product',
    name: 'Logo to Product',
    description: 'Apply a logo or design template onto a product image.',
    url: 'https://c3d.app.n8n.cloud/webhook/cca677b6-7856-4ee7-9f76-f32f6c210edd',
    type: 'dual-image'
  },
  {
    id: 'custom-image-pipeline',
    name: 'Product Variation Generator',
    description: 'Process an uploaded image via the configured webhook.',
    url: 'https://c3d.app.n8n.cloud/webhook/1a1f2dc9-93e5-4455-8421-2e9e85b84742',
    type: 'image'
  },
   {
    id: 'Tshirt Gen',
    name: 'Tshirt Generator',
    description: 'Turn Ideas into Tshirt reality',
    url: 'https://c3d.app.n8n.cloud/webhook/2464864c-b36d-4131-8850-40ba5d28bddf',
    type: 'text'
  }
];

export const GenerationForm: React.FC<GenerationFormProps> = ({ onSubmit, isLoading, onWorkflowChange, stagedImage }) => {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(WORKFLOWS[1].id); // Default to product-gen, not chatbot initially to show form
  const [prompt, setPrompt] = useState('');
  const [variations, setVariations] = useState(3);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [selectedTemplateImage, setSelectedTemplateImage] = useState<File | null>(null);

  const activeWorkflow = WORKFLOWS.find(w => w.id === selectedWorkflowId) || WORKFLOWS[1];

  // Watch for staged image (reused output)
  useEffect(() => {
    if (stagedImage) {
      setSelectedImage(stagedImage);
      
      // Auto-switch to an image-compatible workflow if current one is text-only
      // This is a UX nicety so the user doesn't have to manually switch
      if (activeWorkflow.type === 'text' && selectedWorkflowId !== 'ai-chatbot') {
        const defaultImageWorkflow = WORKFLOWS.find(w => w.id === 'image-remix');
        if (defaultImageWorkflow) {
             handleWorkflowSelection(defaultImageWorkflow.id);
        }
      }
    }
  }, [stagedImage]);

  // Workflows that do not require user text input
  // custom-process removed from list but kept in check logic to prevent errors if re-added
  const promptHidden = activeWorkflow.id === 'custom-process' || 
                       activeWorkflow.id === 'image-to-svg' || 
                       activeWorkflow.id === 'tech-pack-gen' || 
                       activeWorkflow.id === 'ai-photo-studio';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Allow submission without prompt for hidden workflows
    if (!promptHidden && !prompt.trim()) return;

    if ((activeWorkflow.type === 'image' || activeWorkflow.type === 'dual-image') && !selectedImage) {
        alert("Please upload the main product image.");
        return;
    }

    if (activeWorkflow.type === 'dual-image' && !selectedTemplateImage) {
        alert("Please upload the template/logo image.");
        return;
    }

    onSubmit({ 
      prompt: promptHidden ? 'Auto-Process' : prompt, 
      variations, 
      workflow: activeWorkflow,
      image: selectedImage || undefined,
      templateImage: selectedTemplateImage || undefined
    });
  };

  const isFormValid = () => {
    if (isLoading) return false;
    // Allow valid form without prompt for hidden workflows
    if (!promptHidden && !prompt.trim()) return false;
    
    if ((activeWorkflow.type === 'image' || activeWorkflow.type === 'dual-image') && !selectedImage) return false;
    if (activeWorkflow.type === 'dual-image' && !selectedTemplateImage) return false;
    
    return true;
  };

  const getPlaceholder = () => {
    if (activeWorkflow.id === 'tech-pack-gen') return "Describe any specific details you want included in the tech pack...";
    if (activeWorkflow.id === 'ai-photo-studio') return "Describe the background, lighting, and environment...";
    if (activeWorkflow.id === 'lifestyle-creative') return "Describe the scene, mood, lighting, and placement (e.g. 'on a wooden table during sunset')...";
    if (activeWorkflow.id === 'Tshirt Gen') return "Describe the graphic style and elements...";
    if (activeWorkflow.id === 'logo-to-product') return "Describe how the logo should be applied...";
    if (activeWorkflow.type === 'text') return "Describe the object, materials, and style...";
    return "Describe the changes you want to make...";
  };

  const getExamplePrompt = () => {
    if (activeWorkflow.id === 'tech-pack-gen') return "Generate a detailed tech pack including HTS classification codes, bill of materials, and sewing specifications.";
    if (activeWorkflow.id === 'ai-photo-studio') return "Professional studio shot, soft lighting, marble countertop background, 4k resolution";
    if (activeWorkflow.id === 'lifestyle-creative') return "A cozy living room setting, warm afternoon lighting, placed on a coffee table with a blurred background.";
    if (activeWorkflow.id === 'Tshirt Gen') return "80s Retro Synthwave style with neon colors, grid background, sunset";
    if (activeWorkflow.id === 'logo-to-product') return "Place the logo on the center of the bottle, make it look embossed with a matte finish";
    if (activeWorkflow.type === 'text') return "seamless digital pattern swatch, modern floral, pastel colors, soft gradients, continuous";
    return "Change the color to red and add a glossy finish";
  }

  const getLabel = () => {
    if (activeWorkflow.id === 'tech-pack-gen') return "Tech Pack Details / Specs";
    if (activeWorkflow.id === 'ai-photo-studio') return "Scene Description";
    if (activeWorkflow.id === 'lifestyle-creative') return "Lifestyle Context / Scene";
    if (activeWorkflow.id === 'Tshirt Gen') return "Type of Graphic Art";
    if (activeWorkflow.type === 'text') return "Product Styling / Type";
    return "Instructions / Direction";
  }

  const handleWorkflowSelection = (workflowId: string) => {
    setSelectedWorkflowId(workflowId);
    
    if (onWorkflowChange) {
      onWorkflowChange(workflowId);
    }
    
    if (workflowId === 'ai-chatbot') return; // Don't reset fields if we're just switching to chat mode

    setPrompt('');
    // Only clear images if we are NOT using a staged image or if switching workflows manually
    // But since we can't easily distinguish manual switch vs auto-switch, we'll keep the image
    // if it exists in state, otherwise null. 
    // Actually, best UX: If switching workflows, keep the image if it exists. 
    // Let user remove it if they want.
    
    // Set appropriate defaults for numeric inputs
    if (workflowId === 'image-to-svg') {
      setVariations(16); // Default max colors
    } else {
      setVariations(3); // Default variations
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Workflow Selector */}
      <div className="space-y-2">
        <label className="flex items-center space-x-2 text-sm font-medium text-slate-300">
          <Settings2 className="w-4 h-4 text-indigo-400" />
          <span>Select Process</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WORKFLOWS.filter(w => w.id !== 'image-to-key-data').map((workflow) => (
            <button
              key={workflow.id}
              type="button"
              onClick={() => handleWorkflowSelection(workflow.id)}
              disabled={isLoading}
              className={`p-3 rounded-xl border text-left transition-all duration-200 flex flex-col gap-1
                ${selectedWorkflowId === workflow.id 
                  ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-[0_0_15px_-3px_rgba(79,70,229,0.2)]' 
                  : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                }
              `}
            >
              <div className="flex items-center space-x-2">
                {workflow.id === 'ai-chatbot' ? <MessageSquareText className="w-4 h-4" /> :
                 workflow.id === 'custom-process' ? <FileJson className="w-4 h-4" /> : 
                 workflow.id === 'tech-pack-gen' ? <ClipboardList className="w-4 h-4" /> :
                 workflow.id === 'ai-photo-studio' ? <Camera className="w-4 h-4" /> :
                 workflow.id === 'lifestyle-creative' ? <Armchair className="w-4 h-4" /> :
                 workflow.id === 'logo-to-product' ? <Stamp className="w-4 h-4" /> :
                 workflow.id === 'custom-image-pipeline' ? <Wand2 className="w-4 h-4" /> :
                 workflow.id === 'image-to-svg' ? <PenTool className="w-4 h-4" /> :
                 workflow.type === 'text' ? <Type className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                <span className="font-semibold text-sm">{workflow.name}</span>
              </div>
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500 px-1 min-h-[1.5em]">{activeWorkflow.description}</p>
      </div>

      {selectedWorkflowId !== 'ai-chatbot' && (
        <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          
          {/* Dual Image Workflow UI */}
          {activeWorkflow.type === 'dual-image' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                  <label className="flex items-center space-x-2 text-sm font-medium text-slate-300">
                    <ImageIcon className="w-4 h-4 text-indigo-400" />
                    <span>Product Image</span>
                  </label>
                  <FileUploader 
                    onUpload={setSelectedImage} 
                    isLoading={isLoading} 
                    label="Product Image"
                    subLabel="Target Object"
                    compact={true}
                    forcedFile={selectedImage}
                  />
              </div>
              <div className="space-y-2">
                  <label className="flex items-center space-x-2 text-sm font-medium text-slate-300">
                    <Stamp className="w-4 h-4 text-indigo-400" />
                    <span>Template / Logo</span>
                  </label>
                  <FileUploader 
                    onUpload={setSelectedTemplateImage} 
                    isLoading={isLoading} 
                    label="Logo / Template"
                    subLabel="Design to apply"
                    compact={true}
                  />
              </div>
            </div>
          )}

          {/* Single Image Workflow UI */}
          {activeWorkflow.type === 'image' && (
            <div className="space-y-2">
              <label className="flex items-center space-x-2 text-sm font-medium text-slate-300">
                <ImageIcon className="w-4 h-4 text-indigo-400" />
                <span>
                  {activeWorkflow.id === 'tech-pack-gen' ? 'Product Design / Sketch' : 
                    activeWorkflow.id === 'image-to-svg' ? 'Raster Image (JPG/PNG)' : 'Source Image'}
                </span>
              </label>
              <FileUploader 
                onUpload={setSelectedImage} 
                isLoading={isLoading} 
                forcedFile={selectedImage}
              />
            </div>
          )}

          {/* Prompt Input - HIDDEN for specific workflows */}
          {!promptHidden && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="prompt" className="flex items-center space-x-2 text-sm font-medium text-slate-300">
                  <Type className="w-4 h-4 text-indigo-400" />
                  <span>{getLabel()}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setPrompt(getExamplePrompt())}
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 text-xs font-medium transition-all hover:scale-105"
                  title="Auto-fill example text"
                >
                  <Wand className="w-3 h-3" />
                  <span>Try Example</span>
                </button>
              </div>
              <div className="relative group">
                <textarea
                  id="prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={getPlaceholder()}
                  disabled={isLoading}
                  className="w-full h-32 bg-slate-950/50 border border-slate-700 rounded-xl p-4 text-slate-100 placeholder:text-slate-600 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 outline-none transition-all resize-none"
                  required
                />
                <div className="absolute inset-0 rounded-xl bg-indigo-500/5 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity" />
              </div>
            </div>
          )}

          {/* Variations / Max Colors Slider (For Text Workflow OR Image to SVG) */}
          {(activeWorkflow.type === 'text' || activeWorkflow.id === 'image-to-svg') && (
            <div className="space-y-4 bg-slate-950/30 p-5 rounded-xl border border-slate-800">
              <div className="flex items-center justify-between">
                <label htmlFor="variations" className="flex items-center space-x-2 text-sm font-medium text-slate-300">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span>
                      {activeWorkflow.id === 'image-to-svg' ? 'Max Fill Colors' : 
                      (activeWorkflow.id === 'Tshirt Gen' ? 'Number of Ideas' : 'Number of Variations')}
                  </span>
                </label>
                <span className="px-3 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-sm font-mono font-bold">
                  {variations}
                </span>
              </div>
              
              <input
                type="range"
                id="variations"
                min={activeWorkflow.id === 'image-to-svg' ? "2" : "1"}
                max={activeWorkflow.id === 'image-to-svg' ? "32" : "10"}
                step="1"
                value={variations}
                onChange={(e) => setVariations(parseInt(e.target.value))}
                disabled={isLoading}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400"
              />
              <div className="flex justify-between text-xs text-slate-600 font-mono">
                <span>{activeWorkflow.id === 'image-to-svg' ? '2' : '1'}</span>
                <span>{activeWorkflow.id === 'image-to-svg' ? '16' : '5'}</span>
                <span>{activeWorkflow.id === 'image-to-svg' ? '32' : '10'}</span>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!isFormValid()}
            className={`
              w-full flex items-center justify-center space-x-2 py-4 rounded-xl text-sm font-bold tracking-wide uppercase transition-all duration-300 shadow-lg
              ${!isFormValid()
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700' 
                : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-500/25 hover:shadow-indigo-500/40 border border-indigo-400/20 transform hover:-translate-y-0.5'
              }
            `}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>
                  {promptHidden ? 'Run Process' : 'Generate Results'}
                </span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
};