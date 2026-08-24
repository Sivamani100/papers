"use client";

import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Download, 
  Copy, 
  Bookmark, 
  RotateCw, 
  SlidersHorizontal,
  Check,
  FileImage,
  Sparkles,
  Maximize2
} from 'lucide-react';
import { useStore } from "@/lib/store";
import { electronBridge } from "@/lib/electron-bridge";
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ImageResultProps {
  onRefine: () => void;
  onRegenerate: () => void;
}

export default function ImageResult({ onRefine, onRegenerate }: ImageResultProps) {
  const currentImage = useStore((state) => state.currentImage);
  const currentImagePath = useStore((state) => state.currentImagePath);
  const currentPrompt = useStore((state) => state.currentPrompt);
  const figureType = useStore((state) => state.figureType);
  const saveToGallery = useStore((state) => state.saveToGallery);
  const isExecuting = useStore((state) => state.generationStatus === 'executing');
  const lastExecutedAt = useStore((state) => state.lastExecutedAt);
  
  const [isCopied, setIsCopied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [galleryName, setGalleryName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  if (!currentImage || !currentImagePath) {
    return (
      <Card className="w-full h-[400px] border-2 border-dashed border-border flex flex-col items-center justify-center text-center p-6 bg-card rounded-xl">
        <div className="p-4 bg-muted text-muted-foreground rounded-full mb-3">
          <FileImage size={40} />
        </div>
        <h3 className="font-semibold text-foreground">Your generated figure will appear here</h3>
        <p className="text-xs text-muted-foreground max-w-xs mt-1 leading-normal">
          Describe your chart, answer a few specifications, and Snooze will write and execute a custom script locally.
        </p>
      </Card>
    );
  }

  const getFileExtension = () => {
    return currentImagePath.split('.').pop() || 'png';
  };

  const handleDownload = async () => {
    const ext = getFileExtension();
    const defaultName = `figure_${Date.now()}.${ext}`;
    
    try {
      const savePath = await electronBridge.dialog.saveFile(defaultName);
      if (!savePath) return; // User cancelled

      const res = await electronBridge.python.saveImage(currentImagePath, savePath);
      if (res.success) {
        toast.success(`Figure successfully saved to ${savePath.split('\\').pop()}`);
      } else {
        throw new Error(res.error || 'Failed to copy image');
      }
    } catch (err) {
      toast.error('Failed to download figure.');
      console.error(err);
    }
  };

  const handleCopyToClipboard = async () => {
    try {
      const response = await fetch(currentImage);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]);
      setIsCopied(true);
      toast.success('Copied to clipboard!');
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      toast.error('Failed to copy to clipboard.');
      console.error(err);
    }
  };

  const handleSaveToGallery = async () => {
    const name = galleryName.trim() || `Figure - ${figureType || 'Visualization'}`;
    try {
      await saveToGallery(name, [figureType || 'custom']);
      setIsSaved(true);
      toast.success('Successfully added to Figure Gallery!');
      setShowSaveDialog(false);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (err) {
      toast.error('Failed to save to gallery.');
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border border-border shadow-sm bg-card overflow-hidden rounded-xl">
        <CardContent className="p-3 relative flex items-center justify-center bg-muted/30 min-h-[300px]">
          {/* Zoom Modal wrapper */}
          <Dialog>
            <DialogTrigger className="absolute top-3 right-3 bg-background/85 hover:bg-background text-foreground border border-border cursor-pointer shadow-sm z-10 w-8 h-8 rounded-lg flex items-center justify-center">
              <Maximize2 size={16} />
            </DialogTrigger>
            <DialogContent className="max-w-[90vw] max-h-[90vh] p-2 flex items-center justify-center bg-black/90 border-none">
              <img
                key={lastExecutedAt}
                src={currentImage}
                alt="Zoomed Figure"
                className="max-w-full max-h-[85vh] object-contain rounded-md"
              />
            </DialogContent>
          </Dialog>

          {/* Render main image */}
          <img
            key={lastExecutedAt}
            src={currentImage}
            alt="Generated Scientific Figure"
            className="w-full max-h-[450px] object-contain rounded-lg shadow-sm border border-border bg-background"
          />
        </CardContent>
      </Card>

      {/* Primary Actions List */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-3 rounded-xl shadow-sm">
        <div className="flex items-center gap-2">
          {/* Download button */}
          <Button
            onClick={handleDownload}
            disabled={isExecuting}
            className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm text-xs font-semibold px-4 rounded-lg flex items-center gap-1.5"
          >
            <Download size={14} />
            Export .{getFileExtension().toUpperCase()}
          </Button>

          {/* Copy button */}
          <Button
            variant="outline"
            onClick={handleCopyToClipboard}
            disabled={isExecuting}
            className="border-border text-foreground hover:bg-muted cursor-pointer text-xs font-medium px-3.5 rounded-lg flex items-center gap-1.5"
          >
            {isCopied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            {isCopied ? 'Copied' : 'Copy'}
          </Button>

          {/* Save to Gallery Dialog */}
          <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
            <DialogTrigger
              disabled={isExecuting || isSaved}
              className="border border-border text-foreground hover:bg-muted disabled:opacity-50 disabled:pointer-events-none cursor-pointer text-xs font-medium px-3.5 h-9 rounded-lg flex items-center justify-center gap-1.5 bg-card"
            >
              <Bookmark size={14} className={isSaved ? 'text-emerald-500 fill-current' : ''} />
              {isSaved ? 'Saved' : 'Save to Gallery'}
            </DialogTrigger>
            <DialogContent className="max-w-sm p-5 bg-card border border-border shadow-xl rounded-xl">
              <DialogHeader className="pb-3 border-b border-border">
                <DialogTitle className="text-base font-bold text-foreground">Save Figure to Gallery</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Figure Title</label>
                  <input
                    type="text"
                    placeholder="E.g., Model Accuracy comparison"
                    value={galleryName}
                    onChange={(e) => setGalleryName(e.target.value)}
                    className="w-full text-sm border border-border rounded-lg p-2.5 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 font-sans bg-background text-foreground"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowSaveDialog(false)} className="text-xs rounded-lg border-border text-foreground hover:bg-muted cursor-pointer">
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSaveToGallery} className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg cursor-pointer">
                  Save Figure
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex items-center gap-2">
          {/* Refine prompt */}
          <Button
            variant="ghost"
            onClick={onRefine}
            disabled={isExecuting}
            className="text-foreground hover:bg-muted cursor-pointer text-xs font-semibold px-3 rounded-lg flex items-center gap-1.5"
          >
            <SlidersHorizontal size={14} />
            Refine
          </Button>

          {/* Regenerate same script */}
          <Button
            variant="ghost"
            onClick={onRegenerate}
            disabled={isExecuting}
            className="text-foreground hover:bg-muted cursor-pointer text-xs font-semibold px-3 rounded-lg flex items-center gap-1.5"
          >
            <RotateCw size={14} className={isExecuting ? 'animate-spin' : ''} />
            Regenerate
          </Button>
        </div>
      </div>
    </div>
  );
}
