import React, { useState } from 'react';
import { Copy, Check, ExternalLink, Grid, Download, Code, ChevronDown, ChevronUp, Image as ImageIcon, Database, CheckCircle, XCircle, AlertTriangle, ArrowUpLeft } from 'lucide-react';
import { WebhookResponse } from '../types';

interface ResponseViewerProps {
  response: WebhookResponse | null;
  isLoading: boolean;
  prompt?: string;
  onUseImage?: (url: string) => void;
}

export const ResponseViewer: React.FC<ResponseViewerProps> = ({ response, isLoading, prompt, onUseImage }) => {
  const [copied, setCopied] = useState(false);
  const [showDebug, setShowDebug] = useState(false);

  const handleCopy = () => {
    if (response) {
      navigator.clipboard.writeText(JSON.stringify(response, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const extractImages = (data: any): string[] => {
    const images: Set<string> = new Set();
    
    const traverse = (obj: any) => {
      if (!obj) return;
      
      if (typeof obj === 'string') {
        if (obj.match(/^https?:\/\/.*\.(jpeg|jpg|png|webp|gif)/i) || obj.startsWith('data:image')) {
          images.add(obj);
        } else if (obj.startsWith('iVBORw0KGgo')) { // PNG signature
          images.add(`data:image/png;base64,${obj}`);
        } else if (obj.startsWith('/9j/')) { // JPG signature
          images.add(`data:image/jpeg;base64,${obj}`);
        } else if (obj.startsWith('R0lGOD')) { // GIF signature
          images.add(`data:image/gif;base64,${obj}`);
        } else if (obj.startsWith('UklGR')) { // WebP signature
          images.add(`data:image/webp;base64,${obj}`);
        }
        return;
      }

      if (Array.isArray(obj)) {
        obj.forEach(traverse);
        return;
      }

      if (typeof obj === 'object') {
        Object.keys(obj).forEach(key => {
          // Check for keys that might contain image data
          if ((key === 'url' || key === 'image' || key === 'img' || key.toLowerCase().includes('base64') || key === 'file' || key === 'output' || key === 'variation' || key === 'variations' || key === 'images') && typeof obj[key] === 'string') {
             const val = obj[key];
             // More lenient check for URL-like strings in explicit image fields
             if (val.startsWith('http') || val.startsWith('data:image')) {
                images.add(val);
             } else if (val.startsWith('iVBORw0KGgo')) {
                images.add(`data:image/png;base64,${val}`);
             } else if (val.startsWith('/9j/')) {
                images.add(`data:image/jpeg;base64,${val}`);
             }
          }
          traverse(obj[key]);
        });
      }
    };

    traverse(data);
    return Array.from(images);
  };

  const outputImages = response ? extractImages(response) : [];

  const handleDownload = async (url: string, index: number) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `variation-${index + 1}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (e) {
      // Fallback for cross-origin issues
      window.open(url, '_blank');
    }
  };

  const handleOpenNewTab = (url: string) => {
    if (url.startsWith('http')) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    
    // Handle Base64 Data URLs which are blocked from direct navigation in top-level frames
    const win = window.open();
    if (win) {
      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Image Preview</title>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body { margin: 0; background-color: #0f172a; display: flex; justify-content: center; align-items: center; height: 100vh; overflow: hidden; }
              img { max-width: 100%; max-height: 100%; object-fit: contain; box-shadow: 0 0 20px rgba(0,0,0,0.5); }
            </style>
          </head>
          <body>
            <img src="${url}" alt="Preview" />
          </body>
        </html>
      `;
      win.document.write(html);
      win.document.close();
    }
  };

  const renderDataView = () => {
    if (!response) return null;
    
    // Check for explicit status
    const status = (response.status || '').toString().toLowerCase();
    const isFailed = status === 'failed' || status === 'error';
    const isSuccess = !isFailed;

    // If we have images, we rely on the gallery view below, so we don't show the text result section.
    if (outputImages.length > 0) {
      return null;
    }

    // If no images are found, we default to the status card.
    return (
      <div className={`flex flex-col items-center justify-center p-12 rounded-2xl border ${isSuccess ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-400' : 'bg-red-950/30 border-red-500/30 text-red-400'}`}>
        {isSuccess ? <CheckCircle className="w-16 h-16 mb-4 opacity-80" /> : <XCircle className="w-16 h-16 mb-4 opacity-80" />}
        <p className="text-xl font-bold">{isSuccess ? 'Success' : 'Failed'}</p>
        {response.details && <p className="text-sm opacity-70 mt-2 text-center">{response.details}</p>}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[500px] text-slate-400 space-y-8 animate-pulse">
        <div className="relative">
          <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-20 rounded-full animate-pulse"></div>
          <div className="w-24 h-24 rounded-full border-t-2 border-l-2 border-indigo-500 animate-spin relative z-10"></div>
          <div className="absolute inset-0 flex items-center justify-center z-10">
             <SparklesIcon className="w-10 h-10 text-indigo-400" />
          </div>
        </div>
        <div className="text-center space-y-2">
          <h3 className="text-lg font-medium text-white">Processing</h3>
          <p className="text-sm text-slate-500 max-w-xs mx-auto">
            Sending data to C3D Engine. This usually takes 10-20 seconds...
          </p>
        </div>
      </div>
    );
  }

  if (!response) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[500px] text-slate-600 space-y-6 border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/30">
        <div className="p-4 bg-slate-800/50 rounded-full">
          <Grid className="w-12 h-12 opacity-40 text-indigo-300" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-lg font-medium text-slate-400">Ready to Process</p>
          <p className="text-sm text-slate-600 max-w-[250px] mx-auto">
            Configure your inputs on the left and hit generate.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full flex flex-col space-y-6">
      
      {/* Prompt Summary */}
      {prompt && (
        <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 flex items-start space-x-3">
          <div className="mt-1 p-1 bg-indigo-500/10 rounded-md">
            <SparklesIcon className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Input Prompt</p>
            <p className="text-sm text-slate-200 leading-relaxed font-light">"{prompt}"</p>
          </div>
        </div>
      )}

      {/* Success/Failure Card (Only shown if no images) */}
      {renderDataView()}

      {/* Configuration Warning (Single Binary File vs JSON) */}
      {response.warning && (
        <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-4 flex items-start space-x-3 mb-2">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-400 mb-1">Workflow Configuration Tip</p>
            <p className="text-xs text-amber-200/80 leading-relaxed whitespace-pre-line">
              {response.warning}
            </p>
          </div>
        </div>
      )}

      {/* Image Gallery */}
      {outputImages.length > 0 && (
        <div className={`grid gap-4 ${outputImages.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} auto-rows-fr`}>
          {outputImages.map((img, idx) => (
            <div key={idx} className="group relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl transition-all duration-500 hover:shadow-indigo-900/20 hover:border-indigo-500/30">
               {/* Image Container */}
               <div className="aspect-square w-full relative bg-[url('https://grainy-gradients.vercel.app/noise.svg')]">
                 <img 
                    src={img} 
                    alt={`Variation ${idx + 1}`} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                 />
                 
                 {/* Overlay Actions */}
                 <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                    <div className="flex items-center gap-2 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300 delay-75 flex-wrap">
                      <button 
                        onClick={() => handleDownload(img, idx)}
                        className="flex-1 flex items-center justify-center space-x-2 bg-white text-slate-900 py-2.5 px-3 rounded-lg font-semibold text-sm hover:bg-indigo-50 transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Download</span>
                      </button>
                      
                      {onUseImage && (
                        <button 
                          onClick={() => onUseImage(img)}
                          className="flex items-center justify-center space-x-2 bg-indigo-600 text-white py-2.5 px-3 rounded-lg font-semibold text-sm hover:bg-indigo-500 transition-colors border border-indigo-500/50"
                          title="Use as Input for next workflow"
                        >
                          <ArrowUpLeft className="w-4 h-4" />
                          <span className="hidden sm:inline">Use as Input</span>
                        </button>
                      )}

                      <button 
                        type="button"
                        onClick={() => handleOpenNewTab(img)}
                        className="p-2.5 bg-slate-800/80 backdrop-blur text-white rounded-lg hover:bg-slate-700 transition-colors border border-white/10"
                        title="Open in new tab"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                 </div>

                 {/* Badge */}
                 <div className="absolute top-4 left-4 px-2.5 py-1 bg-black/60 backdrop-blur-md rounded-lg border border-white/10 text-xs font-medium text-white">
                   Result #{idx + 1}
                 </div>
               </div>
            </div>
          ))}
        </div>
      )}

      {/* Collapsible Debug Info */}
      <div className="border-t border-slate-800 pt-6 mt-auto">
        <button 
          onClick={() => setShowDebug(!showDebug)}
          className="flex items-center space-x-2 text-xs font-mono text-slate-500 hover:text-indigo-400 transition-colors mb-4 w-full"
        >
          <Code className="w-4 h-4" />
          <span>Technical Details</span>
          {showDebug ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>

        {showDebug && (
          <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-4 py-2 bg-slate-900/50 border-b border-slate-800">
                <span className="text-xs font-mono text-slate-400">JSON Payload</span>
                <button
                    onClick={handleCopy}
                    className="flex items-center space-x-1.5 px-2 py-1 hover:bg-slate-800 rounded-md text-slate-400 hover:text-white transition-colors text-xs"
                >
                    {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
            </div>
            
            <div className="max-h-[300px] overflow-auto p-4 pt-10 custom-scrollbar">
                <pre className="font-mono text-xs text-indigo-300/80 whitespace-pre-wrap break-all">
                {JSON.stringify(response, null, 2)}
                </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SparklesIcon = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M9 3v4"/><path d="M3 5h4"/><path d="M3 9h4"/></svg>
);