"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from "@/lib/store";
import { electronBridge } from "@/lib/electron-bridge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Images, 
  Search, 
  SlidersHorizontal, 
  Trash2, 
  Download, 
  Copy, 
  Heart, 
  MoreVertical, 
  ImageOff, 
  ExternalLink 
} from 'lucide-react';
import { toast } from 'sonner';
import { GalleryItem } from '@/types';

export default function GalleryPage() {
  const router = useRouter();
  const gallery = useStore((state) => state.gallery);
  const deleteFromGallery = useStore((state) => state.deleteFromGallery);
  const toggleFavorite = useStore((state) => state.toggleFavoriteGalleryItem);
  const setGeneratedScript = useStore((state) => state.setGeneratedScript);
  const setStorePrompt = useStore((state) => state.setCurrentPrompt);
  const setStoreFigureType = useStore((state) => state.setFigureType);
  const setStoreImage = useStore((state) => state.setCurrentImage);

  // States
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');

  // Filter gallery items
  const filteredItems = gallery.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) || 
                          item.prompt.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || item.figureType === filterType;
    return matchesSearch && matchesType;
  });

  // Extract unique figure types for filter dropdown
  const uniqueTypes = Array.from(new Set(gallery.map((g) => g.figureType)));

  const handleDownload = async (item: GalleryItem) => {
    const ext = item.imagePath.split('.').pop() || 'png';
    const defaultName = `${item.name.replace(/\s+/g, '_').toLowerCase()}.${ext}`;
    
    try {
      const savePath = await electronBridge.dialog.saveFile(defaultName);
      if (!savePath) return;

      const res = await electronBridge.python.saveImage(item.imagePath, savePath);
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

  const handleCopyToClipboard = async (item: GalleryItem) => {
    try {
      const response = await fetch(item.imageData);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]);
      toast.success('Figure copied to clipboard!');
    } catch (err) {
      toast.error('Failed to copy to clipboard.');
    }
  };

  const handleLoadToWorkspace = (item: GalleryItem) => {
    // Populate store with gallery item's attributes so user can refine/regenerate
    setStorePrompt(item.prompt);
    setStoreFigureType(item.figureType);
    setGeneratedScript(item.script);
    setStoreImage(item.imageData, item.imagePath);
    toast.success('Figure loaded back to workspace!');
    router.push('/');
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this figure from the gallery?')) {
      await deleteFromGallery(id);
      toast.success('Figure deleted from gallery.');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto h-full flex flex-col overflow-hidden">
      
      {/* Page Header */}
      <div className="flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-450 rounded-xl">
            <Images size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Your Figure Gallery</h1>
            <p className="text-xs text-muted-foreground">Manage and export your saved academic figures.</p>
          </div>
        </div>
        <Badge className="bg-blue-600 hover:bg-blue-650 border-none text-white text-xs px-2.5 py-1">
          {gallery.length} Figures Saved
        </Badge>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 select-none bg-card p-3 border border-border rounded-xl shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-3 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search figures by name or prompt..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs border-border focus:border-blue-400 focus:ring-blue-400 bg-background text-foreground"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <SlidersHorizontal size={16} className="text-muted-foreground shrink-0" />
          <Select value={filterType} onValueChange={(val) => setFilterType(val || 'all')}>
            <SelectTrigger className="w-full sm:w-[180px] bg-background border-border text-foreground text-xs">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="cursor-pointer text-xs">All Types</SelectItem>
              {uniqueTypes.map((type) => (
                <SelectItem key={type} value={type || 'custom'} className="cursor-pointer text-xs">
                  {type ? type.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'Custom'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Grid Container */}
      <div className="flex-1 h-0 min-h-0 overflow-auto pr-1">
        {filteredItems.length === 0 ? (
          <div className="h-[400px] border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center text-center p-6 bg-card">
            <div className="p-4 bg-muted text-muted-foreground rounded-full mb-3">
              <ImageOff size={40} />
            </div>
            <h3 className="font-semibold text-foreground">No figures found</h3>
            <p className="text-xs text-muted-foreground max-w-xs mt-1 leading-normal">
              {gallery.length === 0 
                ? "You haven't saved any figures to your gallery yet. Generate a figure and save it to see it here."
                : "No saved figures match your current filter or search parameters."}
            </p>
            {gallery.length === 0 && (
              <Button onClick={() => router.push('/')} className="mt-4 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm text-xs px-4">
                Generate your first figure
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredItems.map((item) => (
              <Card key={item.id} className="group border border-border shadow-sm hover:shadow-md hover:border-border/80 transition-all bg-card rounded-xl overflow-hidden flex flex-col">
                {/* Image Container with hover zoom / overlay */}
                <div className="relative aspect-video bg-muted/30 border-b border-border flex items-center justify-center overflow-hidden shrink-0">
                  <Dialog>
                    <DialogTrigger className="block w-full h-full p-0 border-none bg-transparent cursor-zoom-in">
                      <img
                        src={item.imageData}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                      />
                    </DialogTrigger>
                    <DialogContent className="max-w-[90vw] max-h-[90vh] p-2 flex items-center justify-center bg-black/90 border-none">
                      <img
                        src={item.imageData}
                        alt={item.name}
                        className="max-w-full max-h-[85vh] object-contain rounded-md"
                      />
                    </DialogContent>
                  </Dialog>

                  {/* Favorite / Heart toggle button */}
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => toggleFavorite(item.id)}
                    className="absolute top-2 left-2 bg-background/85 hover:bg-background text-foreground hover:text-red-500 rounded-lg cursor-pointer h-7 w-7 shadow-sm transition-colors"
                  >
                    <Heart size={14} className={item.isFavorite ? 'text-red-500 fill-current' : 'text-muted-foreground'} />
                  </Button>

                  {/* Open in Workspace overlay button */}
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleLoadToWorkspace(item)}
                    className="absolute top-2 right-2 bg-background/85 hover:bg-background text-foreground hover:text-blue-600 rounded-lg cursor-pointer h-7 w-7 shadow-sm transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <ExternalLink size={14} />
                  </Button>
                </div>

                {/* Footer Info */}
                <CardContent className="p-3.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h3 className="font-semibold text-foreground text-sm truncate leading-snug">{item.name}</h3>
                    <p className="text-[11px] text-muted-foreground truncate leading-relaxed" title={item.prompt}>
                      {item.prompt}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <Badge variant="secondary" className="text-[9px] uppercase font-semibold font-mono tracking-wider text-muted-foreground bg-muted border border-border/30 px-1.5 py-0.5 rounded">
                      {item.figureType.replace('_', ' ')}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground font-medium">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>

                {/* Dropdown Menu actions */}
                <CardFooter className="px-3 py-2 border-t border-border bg-muted/20 flex items-center justify-between shrink-0">
                  <span className="text-[10px] font-mono text-muted-foreground">{item.dpi} DPI</span>
                  
                  <div className="flex items-center gap-1">
                    <DropdownMenu>
                      <DropdownMenuTrigger className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md cursor-pointer flex items-center justify-center border-none outline-none bg-transparent">
                        <MoreVertical size={14} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-40" align="end">
                        <DropdownMenuItem onClick={() => handleDownload(item)} className="cursor-pointer">
                          <Download className="mr-2 h-4.5 w-4.5 text-muted-foreground" />
                          <span className="text-xs">Download File</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleCopyToClipboard(item)} className="cursor-pointer">
                          <Copy className="mr-2 h-4.5 w-4.5 text-muted-foreground" />
                          <span className="text-xs">Copy Image</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleLoadToWorkspace(item)} className="cursor-pointer">
                          <ExternalLink className="mr-2 h-4.5 w-4.5 text-muted-foreground" />
                          <span className="text-xs">Edit Figure</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(item.id)} className="text-rose-600 focus:text-rose-700 cursor-pointer">
                          <Trash2 className="mr-2 h-4.5 w-4.5 text-rose-500" />
                          <span className="text-xs">Delete Figure</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
