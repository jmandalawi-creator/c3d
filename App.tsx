import React, { useState } from 'react';
import { PackageSearch, CheckCircle, AlertCircle, Zap, Activity } from 'lucide-react';
import { GenerationForm } from './components/GenerationForm';
import { ResponseViewer } from './components/ResponseViewer';
import { ChatInterface } from './components/ChatInterface';
import { generateVariations } from './services/n8nService';
import { WebhookResponse, GenerationParams } from './types';

const App: React.FC = () => {
  const [response, setResponse] = useState<WebhookResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastParams, setLastParams] = useState<GenerationParams | null>(null);
  const [isChatMode, setIsChatMode] = useState(false);
  const [stagedImage, setStagedImage] = useState<File | null>(null);

  const handleGenerate = async (params: GenerationParams) => {
    setLoading(true);
    setError(null);
    setResponse(null);
    setLastParams(params);

    try {
      const result = await generateVariations(params);
      setResponse(result);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during generation.");
    } finally {
      setLoading(false);
    }
  };

  const handleWorkflowChange = (workflowId: string) => {
    if (workflowId === 'ai-chatbot') {
      setIsChatMode(true);
      setError(null); // Clear errors when switching modes
    } else {
      setIsChatMode(false);
    }
  };

  const handleUseGeneratedImage = async (imageUrl: string) => {
    try {
      // Convert URL (blob or base64) to a File object
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      const file = new File([blob], "generated_result.png", { type: blob.type || "image/png" });
      
      setStagedImage(file);
      
      // If we are in chat mode, switch back to form mode to show the image
      if (isChatMode) {
        setIsChatMode(false);
      }

      // Scroll to top to show the form
      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (e) {
      console.error("Failed to convert image for reuse", e);
      setError("Could not load the generated image for reuse.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black text-slate-100 selection:bg-indigo-500 selection:text-white">
      <div className="max-w-7xl mx-auto px-6 py-12 md:py-20">
        
        {/* Header Section */}
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center justify-center p-2 px-4 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-medium mb-4">
            <Zap className="w-4 h-4 mr-2" />
            <span>C3D AI Solutions</span>
          </div>
          <h1 
            onClick={() => window.location.reload()}
            className="text-4xl md:text-6xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-100 to-indigo-400 pb-2 cursor-pointer hover:opacity-80 transition-opacity"
          >
            C3D Product Studio
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Describe your product styling and generate multiple design variations instantly through the C3D AI engine.
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          {/* Left Column: Form (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-1 shadow-2xl sticky top-8">
              <div className="bg-slate-900/80 rounded-[22px] p-6 border border-white/5">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
                    <PackageSearch className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-semibold text-white">Design Parameters</h2>
                </div>
                
                <GenerationForm 
                  onSubmit={handleGenerate} 
                  isLoading={loading} 
                  onWorkflowChange={handleWorkflowChange}
                  stagedImage={stagedImage}
                />
                
                {error && !isChatMode && (
                  <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start space-x-3 animate-fadeIn">
                    <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                    <div className="w-full">
                      <h4 className="text-sm font-semibold text-red-400">Generation Failed</h4>
                      <p className="text-sm text-red-300/80 mt-1 whitespace-pre-wrap font-medium">{error}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Status Steps - Hidden on small screens */}
            {!isChatMode && (
              <div className="hidden lg:flex flex-col space-y-4 px-4 text-slate-500 text-sm font-medium pt-4">
                <div className="flex items-center space-x-3 text-indigo-400">
                  <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-sm font-bold border border-indigo-500/20">1</div>
                  <span>Define Styling & Variations</span>
                </div>
                <div className={`flex items-center space-x-3 ${loading ? 'text-indigo-400' : ''}`}>
                   <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border transition-colors ${loading ? 'bg-indigo-500/20 border-indigo-500/20' : 'bg-slate-800/50 border-slate-700'}`}>2</div>
                  <span>Process via C3D Engine</span>
                </div>
                <div className={`flex items-center space-x-3 ${response ? 'text-emerald-400' : ''}`}>
                   <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border transition-colors ${response ? 'bg-emerald-500/20 border-emerald-500/20' : 'bg-slate-800/50 border-slate-700'}`}>3</div>
                  <span>Review Generated Results</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Output (8 cols) */}
          <div className="lg:col-span-8 h-full min-h-[600px]">
             {isChatMode ? (
               <ChatInterface />
             ) : (
               <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-1 shadow-2xl h-full">
                <div className="bg-slate-900/80 rounded-[22px] p-6 border border-white/5 h-full flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-teal-500/20 rounded-lg text-teal-400">
                        <Activity className="w-6 h-6" />
                      </div>
                      <h2 className="text-xl font-semibold text-white">Generated Output</h2>
                    </div>
                    {response && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_10px_-3px_rgba(16,185,129,0.3)]">
                        <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                        Success
                      </span>
                    )}
                  </div>

                  <div className="flex-grow">
                     <ResponseViewer 
                      response={response} 
                      isLoading={loading} 
                      prompt={lastParams?.prompt}
                      onUseImage={handleUseGeneratedImage}
                    />
                  </div>
                </div>
              </div>
             )}
          </div>
          
        </div>

        {/* Footer */}
        <div className="mt-20 border-t border-slate-800 pt-8 text-center text-slate-500 text-sm">
          <p>Powered by <span className="text-slate-400 font-mono bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">C3D AI Solutions</span></p>
        </div>

      </div>
    </div>
  );
};

export default App;