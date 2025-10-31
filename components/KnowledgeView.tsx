import React, { useState, useRef, useEffect } from 'react';
import { UploadIcon, ImageIcon, TrashIcon, WarningIcon, RefreshIcon } from './icons';
import type { Knowledge } from '../types';

interface KnowledgeViewProps {
  currentKnowledge: Knowledge;
  onSave: (knowledge: Knowledge) => void;
}

// Local state type for managing image uploads
type ImageState = {
  id: string;
  file?: File;
  previewUrl?: string; // For instant local previews
  data?: string;
  mimeType?: string;
  status: 'uploading' | 'completed' | 'error';
  error?: string;
};

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
        if (typeof reader.result === 'string') {
            resolve(reader.result.split(',')[1]);
        } else {
            reject(new Error("FileReader result was not a string, cannot convert to base64."));
        }
    };
    reader.onerror = (error) => reject(new Error(`FileReader failed to read blob: ${error}`));
    reader.readAsDataURL(blob);
  });
}

export const KnowledgeView: React.FC<KnowledgeViewProps> = ({ currentKnowledge, onSave }) => {
  const [text, setText] = useState(currentKnowledge.text);
  const [images, setImages] = useState<ImageState[]>(() => 
    currentKnowledge.images.map(img => ({
      id: self.crypto.randomUUID(),
      data: img.data,
      mimeType: img.mimeType,
      status: 'completed',
    }))
  );

  const [saveStatus, setSaveStatus] = useState<'idle' | 'dirty' | 'saving' | 'saved'>('idle');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const textFileInputRef = useRef<HTMLInputElement>(null);
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  // Auto-save logic with debouncing
  useEffect(() => {
    // Create a version of the knowledge base that is safe to save (only completed images)
    const savableKnowledge: Knowledge = {
      text,
      images: images
        .filter(img => img.status === 'completed' && img.data)
        .map(img => ({ data: img.data!, mimeType: img.mimeType! })),
    };

    const hasTextChanged = savableKnowledge.text !== currentKnowledge.text;
    const haveImagesChanged = JSON.stringify(savableKnowledge.images) !== JSON.stringify(currentKnowledge.images);
    
    if (!hasTextChanged && !haveImagesChanged) {
        return;
    }

    setSaveStatus('dirty');
    const debounceTimer = setTimeout(() => {
        setSaveStatus('saving');
        onSave(savableKnowledge);
        
        setTimeout(() => {
            setSaveStatus('saved');
            setTimeout(() => setSaveStatus('idle'), 2000);
        }, 500);
    }, 1500);

    return () => clearTimeout(debounceTimer);
  }, [text, images, currentKnowledge, onSave]);

  const handleTextFileUpload = () => textFileInputRef.current?.click();
  const handleImageFileUpload = () => imageFileInputRef.current?.click();

  const handleTextFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Clear previous errors on new upload attempt
    setUploadError(null);

    const reader = new FileReader();

    reader.onload = () => {
      const fileContent = reader.result;
      if (typeof fileContent === 'string') {
        setText(fileContent);
      } else {
        const errorMessage = `Error: Could not read content from "${file.name}". The file might be corrupted or in an unsupported format.`;
        setUploadError(errorMessage);
        setTimeout(() => setUploadError(null), 5000);
      }
    };

    reader.onerror = () => {
        console.error("FileReader error:", reader.error);
        const errorMessage = `Error: Failed to read file "${file.name}". Reason: ${reader.error?.message || 'Unknown error'}`;
        setUploadError(errorMessage);
        setTimeout(() => setUploadError(null), 5000);
    };

    reader.readAsText(file);
    
    // Reset the file input so the user can upload the same file again if they want
    event.target.value = '';
  };

  const processImageFile = async (imageEntry: ImageState) => {
    try {
        if (!imageEntry.file) throw new Error("File not found for processing.");
        
        const base64Data = await blobToBase64(imageEntry.file);
        
        // On success, update with data, set status to completed, and clean up
        setImages(prev => prev.map(img => 
            img.id === imageEntry.id 
            ? { ...img, status: 'completed', data: base64Data, mimeType: imageEntry.file?.type, file: undefined, previewUrl: undefined } 
            : img
        ));

        // Clean up the object URL after processing
        if (imageEntry.previewUrl) {
            URL.revokeObjectURL(imageEntry.previewUrl);
        }
    } catch (error) {
        console.error("Error processing image file:", error);
        // On failure, set status to error
        setImages(prev => prev.map(img => 
            img.id === imageEntry.id 
            ? { ...img, status: 'error', error: "Failed to process image." } 
            : img
        ));
    }
  };

  const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    // FIX: Explicitly type `file` as `any` to prevent type inference issues where it becomes `unknown`.
    // This resolves assignment errors for `ImageState` and `URL.createObjectURL`.
    const newImageEntries: ImageState[] = Array.from(files).map((file: any) => ({
        id: self.crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file), // Create a temporary URL for instant preview
        status: 'uploading', // Initial status
    }));

    setImages(prevImages => [...prevImages, ...newImageEntries]);
    
    // Process each new file
    newImageEntries.forEach(processImageFile);

    event.target.value = '';
  };

  const handleRetryImage = (id: string) => {
    const imageToRetry = images.find(img => img.id === id);
    if (imageToRetry) {
        // Reset status to uploading before retrying
        setImages(prev => prev.map(img => img.id === id ? { ...img, status: 'uploading', error: undefined } : img));
        processImageFile(imageToRetry);
    }
  };

  const handleRemoveImage = (idToRemove: string) => {
    setImages(currentImages => {
        const imageToRemove = currentImages.find(img => img.id === idToRemove);
        // Revoke the object URL to prevent memory leaks
        if (imageToRemove?.previewUrl) {
            URL.revokeObjectURL(imageToRemove.previewUrl);
        }
        return currentImages.filter(img => img.id !== idToRemove);
    });
  };

  return (
    <div className="flex flex-col bg-slate-800/60 rounded-lg p-4 sm:p-6 gap-4 border border-slate-700/50 shadow-2xl">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
        <div>
          <h2 className="text-xl font-semibold text-gray-100">Knowledge Base</h2>
          <p className="text-sm text-slate-400">
            Provide context for the chatbot. Changes are saved automatically.
          </p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
        <div className="flex flex-col gap-3">
            <label className="text-base font-medium text-slate-300">Text Content</label>
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your knowledge base here or upload a file..."
                className="w-full h-full bg-slate-900 border border-slate-700 rounded-lg p-4 text-sm resize-none focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-all duration-300 shadow-inner min-h-[200px] md:min-h-0"
            />
        </div>
        <div className="flex flex-col gap-3">
            <label className="text-base font-medium text-slate-300">Screenshots</label>
            <div className="flex-1 flex items-center bg-slate-900 border border-slate-700 rounded-lg p-4 relative overflow-hidden shadow-inner min-h-[200px] md:min-h-0">
                {images.length > 0 ? (
                    <div className="flex w-full h-full space-x-4 overflow-x-auto">
                        {images.map((img, index) => (
                            <div key={img.id} className="relative flex-shrink-0 h-full w-48 group bg-slate-800 rounded-lg flex items-center justify-center border border-slate-700/80 overflow-hidden">
                                {/* Image Preview */}
                                {(img.previewUrl || img.data) && (
                                     <img 
                                        src={img.data ? `data:${img.mimeType};base64,${img.data}` : img.previewUrl} 
                                        alt={`Knowledge screenshot ${index + 1}`} 
                                        className="h-full w-full object-contain rounded-md p-1"
                                    />
                                )}

                                {/* Uploading Overlay */}
                                {img.status === 'uploading' && (
                                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-slate-300">
                                        <div className="w-6 h-6 border-2 border-slate-400 border-t-white rounded-full animate-spin"></div>
                                        <p className="text-xs mt-2 font-semibold">Processing...</p>
                                    </div>
                                )}
                                
                                {/* Error State */}
                                {img.status === 'error' && (
                                    <div className="flex flex-col items-center justify-center p-2 text-center">
                                        <WarningIcon className="w-10 h-10 text-red-500 mb-2"/>
                                        <p className="text-sm font-semibold text-red-400">Upload Failed</p>
                                        <div className="flex gap-2 mt-3">
                                            <button onClick={() => handleRetryImage(img.id)} className="flex items-center gap-1.5 text-xs px-2 py-1 bg-slate-600 hover:bg-slate-500 rounded-md transition-colors font-semibold">
                                                <RefreshIcon className="w-3 h-3" />
                                                Retry
                                            </button>
                                            <button onClick={() => handleRemoveImage(img.id)} className="flex items-center gap-1.5 text-xs px-2 py-1 bg-slate-600 hover:bg-red-500 rounded-md transition-colors">
                                                <TrashIcon className="w-3 h-3"/>
                                                Remove
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Remove Button (for non-error states) */}
                                {img.status !== 'error' && (
                                    <button 
                                        onClick={() => handleRemoveImage(img.id)}
                                        className="absolute top-2 right-2 p-1.5 bg-slate-900/60 text-white rounded-full hover:bg-red-600/90 transition-all opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100"
                                        aria-label="Remove image"
                                    >
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center text-slate-500 m-auto">
                        <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p className="font-medium">No screenshots uploaded</p>
                        <p className="text-xs">Click the button below to add images.</p>
                    </div>
                )}
            </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-end items-center gap-3 pt-4 border-t border-slate-700/50">
        <div className="flex-grow text-left min-h-[24px]">
            {saveStatus === 'dirty' && <p className="text-sm text-yellow-400">Unsaved changes...</p>}
            {saveStatus === 'saving' && <p className="text-sm text-cyan-400 animate-pulse">Auto-saving...</p>}
            {saveStatus === 'saved' && <p className="text-sm text-green-400">✓ All changes saved</p>}
            {uploadError && <p className="text-sm text-red-400">{uploadError}</p>}
        </div>
        <button
          onClick={handleTextFileUpload}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-600 text-white font-semibold hover:bg-slate-500 transition-colors w-full sm:w-auto"
        >
          <UploadIcon className="w-5 h-5" />
          Upload Text
        </button>
        <button
          onClick={handleImageFileUpload}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-600 text-white font-semibold hover:bg-slate-500 transition-colors w-full sm:w-auto"
        >
          <ImageIcon className="w-5 h-5" />
          Upload Images
        </button>
      </div>
       <input 
        type="file"
        ref={textFileInputRef}
        onChange={handleTextFileChange}
        className="hidden"
        accept="text/plain,.txt,.md"
      />
      <input 
        type="file"
        ref={imageFileInputRef}
        onChange={handleImageFileChange}
        className="hidden"
        accept="image/*"
        multiple
      />
    </div>
  );
};