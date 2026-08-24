"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useStore } from "@/lib/store";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import { Loader2, Sparkles, Images, Clock, Settings, Trash2, Copy, FileCode2 } from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { toast } from 'sonner';

interface AppShellProps {
  children: React.ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  
  const initStore = useStore((state) => state.initStore);
  const isHydrated = useStore((state) => state.isHydrated);
  const isOnboarded = useStore((state) => state.isOnboarded);
  const generatedScript = useStore((state) => state.generatedScript);
  const clearHistory = useStore((state) => state.clearHistory);
  const defaultTheme = useStore((state) => state.defaultTheme);
  const isNavigating = useStore((state) => state.isNavigating);
  const setIsNavigating = useStore((state) => state.setIsNavigating);

  const [openCommand, setOpenCommand] = useState(false);

  // Synchronize dark class on HTML element for global theme support
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isDark = defaultTheme === 'academic-dark';
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [defaultTheme]);

  // Reset navigation status when route finishes loading
  useEffect(() => {
    setIsNavigating(false);
  }, [pathname, setIsNavigating]);

  // Initialize store settings on load
  useEffect(() => {
    initStore();
  }, [initStore]);

  // Handle route protection: redirect if not onboarded
  useEffect(() => {
    if (isHydrated && !isOnboarded) {
      router.push('/onboarding');
    }
  }, [isHydrated, isOnboarded, router]);

  // Keyboard shortcut listener for Ctrl+K / Cmd+K
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpenCommand((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleCopyScript = () => {
    if (!generatedScript) {
      toast.error('No script generated yet.');
      return;
    }
    navigator.clipboard.writeText(generatedScript);
    toast.success('Script copied to clipboard!');
    setOpenCommand(false);
  };

  const handleClearHistoryAction = async () => {
    if (confirm('Clear all generation history? This cannot be undone.')) {
      await clearHistory();
      toast.success('History cleared.');
      setOpenCommand(false);
    }
  };

  const navigateTo = (path: string) => {
    setIsNavigating(true);
    router.push(path);
    setOpenCommand(false);
  };

  // If not hydrated yet, show premium loading screen
  if (!isHydrated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background space-y-4 select-none">
        <div className="relative flex items-center justify-center w-16 h-16 bg-blue-600 rounded-xl shadow-md animate-pulse">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-8 h-8"
          >
            <g transform="translate(-1, 2) scale(0.9)">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </g>
            <path d="M19 3h3l-3 4h3" strokeWidth="2" />
            <path d="M15 7h2.5l-2.5 3h2.5" strokeWidth="1.6" />
            <path d="M11 11h2l-2 2.5h2" strokeWidth="1.2" />
          </svg>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          Initializing Snooze...
        </div>
      </div>
    );
  }

  // If onboarded, display full dashboard shell
  return (
    <div className="flex w-full h-screen bg-background overflow-hidden flex-col">
      <div className="flex flex-1 overflow-hidden w-full">
        {/* Fixed Sidebar */}
        <Sidebar />

        {/* Main Panel */}
        <div className="flex flex-col flex-1 min-w-0 relative animate-in fade-in duration-300">
          {isNavigating && (
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 animate-pulse z-50 overflow-hidden" />
          )}
          <TopBar onOpenCommandPalette={() => setOpenCommand(true)} />
          <main className="flex-1 overflow-auto bg-background">
            {children}
          </main>
        </div>
      </div>

      {/* Command Palette Dialog */}
      <CommandDialog open={openCommand} onOpenChange={setOpenCommand}>
        <CommandInput placeholder="Type a command or search page..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            <CommandItem onSelect={() => navigateTo('/')} className="cursor-pointer">
              <Sparkles className="mr-2 h-4 w-4 text-blue-600" />
              <span>New Figure Generation</span>
            </CommandItem>
            <CommandItem onSelect={() => navigateTo('/gallery')} className="cursor-pointer">
              <Images className="mr-2 h-4 w-4 text-indigo-500" />
              <span>Open Figure Gallery</span>
            </CommandItem>
            <CommandItem onSelect={() => navigateTo('/history')} className="cursor-pointer">
              <Clock className="mr-2 h-4 w-4 text-emerald-500" />
              <span>View Generation History</span>
            </CommandItem>
            <CommandItem onSelect={() => navigateTo('/settings')} className="cursor-pointer">
              <Settings className="mr-2 h-4 w-4 text-amber-500" />
              <span>Settings</span>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Actions">
            <CommandItem onSelect={handleCopyScript} className="cursor-pointer">
              <Copy className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>Copy Last Generated Script</span>
            </CommandItem>
            <CommandItem onSelect={handleClearHistoryAction} className="cursor-pointer text-rose-600 focus:text-rose-700">
              <Trash2 className="mr-2 h-4 w-4 text-rose-500" />
              <span>Clear History</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
}
