import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, FileUp, Loader2 } from 'lucide-react';

interface FileUploaderProps {
  onUpload: (file: File) => void;
  isLoading: boolean;
  label?: string;
  subLabel?: string;
  compact?: boolean;
  forcedFile?: File | null;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ 
  onUpload, 
  isLoading, 
  label = "Drop your image here", 
  subLabel = "or click to browse from your device",
  compact = false,
  forcedFile
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Watch for external file updates (e.g. from "Use as Input" feature)
  useEffect(() => {
    if (forcedFile && forcedFile !== selectedFile) {
      handleFile(forcedFile);
    } else if (forcedFile === null && selectedFile !== null && !forcedFile) {
        // If forcedFile is explicitly null, we might want to clear, 
        // but usually we only care about setting it. 
        // We'll leave clearing manual to avoid race conditions unless needed.
    }
  }, [forcedFile]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    // Basic validation for image types
    if (!file.type.startsWith('image/')) {
      alert("Please upload an image file.");
      return;
    }
    
    // Revoke old URL to avoid memory leaks
    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    onUpload(file); // Trigger parent update immediately
  };

  const handleRemove = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    // We can't easily "un-upload" in the parent without a callback for removal, 
    // but the parent usually relies on the upload event. 
    // For now, this just clears the UI. The user must upload again to change it.
  };

  const onButtonClick = () => {
    inputRef.current?.click();
  };

  return (
    <div className="w-full">
      {!selectedFile ? (
        <div
          className={`relative group flex flex-col items-center justify-center w-full ${compact ? 'h-40' : 'h-64'} rounded-2xl border-2 border-dashed transition-all duration-300 ease-in-out cursor-pointer overflow-hidden
            ${dragActive 
              ? 'border-indigo-500 bg-indigo-500/10 scale-[1.02]' 
              : 'border-slate-700 hover:border-indigo-400/50 hover:bg-slate-800/50'
            }
          `}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={onButtonClick}
        >
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleChange}
          />
          
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          
          <div className="z-10 flex flex-col items-center space-y-4 p-6 text-center">
            <div className={`p-3 rounded-full transition-colors duration-300 ${dragActive ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white'}`}>
              <Upload className={`${compact ? 'w-6 h-6' : 'w-8 h-8'}`} />
            </div>
            <div className="space-y-1">
              <p className={`${compact ? 'text-base' : 'text-lg'} font-medium text-white`}>
                {label}
              </p>
              {!compact && (
                <p className="text-sm text-slate-400 group-hover:text-slate-300">
                  {subLabel}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-700 shadow-xl group">
          <img 
            src={previewUrl!} 
            alt="Preview" 
            className={`w-full ${compact ? 'h-40' : 'h-64'} object-contain bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-slate-900`} 
          />
          
          <div className="absolute top-3 right-3 z-10">
            <button
              onClick={handleRemove}
              disabled={isLoading}
              className="p-2 bg-black/60 hover:bg-red-500/80 backdrop-blur-md rounded-full text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              title="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent">
             <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 overflow-hidden mr-4">
                  <div className="p-1.5 bg-indigo-500/20 rounded text-indigo-400">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <span className="text-sm text-slate-300 truncate font-medium">
                    {selectedFile.name}
                  </span>
                  <span className="text-xs text-slate-500 shrink-0">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </span>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};