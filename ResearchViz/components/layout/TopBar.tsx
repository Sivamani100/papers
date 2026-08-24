"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { 
  Badge 
} from "@/components/ui/badge";
import { 
  Avatar, 
  AvatarFallback 
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Settings, 
  Trash2, 
  Info, 
  LogOut,
  Sparkles,
  Command
} from 'lucide-react';
import { useStore } from "@/lib/store";
import { toast } from 'sonner';

interface TopBarProps {
  onOpenCommandPalette: () => void;
}

export default function TopBar({ onOpenCommandPalette }: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const resetAll = useStore((state) => state.resetAll);
  const clearHistory = useStore((state) => state.clearHistory);
  const apiKey = useStore((state) => state.apiKey);
  const selectedModel = useStore((state) => state.selectedModel);
  const setIsNavigating = useStore((state) => state.setIsNavigating);

  const getModelLabel = (model: string) => {
    switch (model) {
      case 'gemini-2.5-flash':
        return 'Gemini 2.5 Flash';
      case 'gemini-2.0-flash':
        return 'Gemini 2.0 Flash';
      case 'gemini-1.5-flash-latest':
      case 'gemini-1.5-flash':
        return 'Gemini 1.5 Flash';
      case 'gemini-2.5-pro':
        return 'Gemini 2.5 Pro';
      case 'gemini-1.5-pro-latest':
      case 'gemini-1.5-pro':
        return 'Gemini 1.5 Pro';
      case 'gemini-2.0-pro-exp-02-05':
        return 'Gemini 2.0 Pro Exp';
      default:
        return 'Gemini AI';
    }
  };

  const getPageTitle = () => {
    switch (pathname) {
      case '/':
        return 'New Figure';
      case '/gallery':
        return 'Figure Gallery';
      case '/history':
        return 'Generation History';
      case '/settings':
        return 'Settings';
      case '/preferences':
        return 'My Preferences';
      case '/chat':
        return 'Paper Chat';
      case '/idea-to-paper':
        return 'Idea to Paper';
      default:
        return 'Dashboard';
    }
  };

  const handleSignOut = async () => {
    await resetAll();
    toast.success('Successfully signed out. Config cleared.');
    setIsNavigating(true);
    router.push('/onboarding');
  };

  const handleClearHistory = async () => {
    if (confirm('Are you sure you want to clear all generation history? This cannot be undone.')) {
      await clearHistory();
      toast.success('Generation history cleared.');
    }
  };

  return (
    <header className="h-[64px] bg-card border-b border-border px-6 flex items-center justify-between shrink-0 select-none">
      {/* Left Section: Breadcrumbs */}
      <div className="flex items-center gap-2">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/" className="text-muted-foreground hover:text-foreground">
                Snooze
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold text-foreground">
                {getPageTitle()}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>



      {/* Right Section: Badges & Profile */}
      <div className="flex items-center gap-4">
        {/* Gemini Active Badge */}
        <div className="flex items-center gap-1.5 bg-blue-500/10 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-900/40 px-2.5 py-1 rounded-md text-xs font-semibold text-blue-700 dark:text-blue-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <Sparkles size={12} className="text-blue-600 dark:text-blue-400 fill-current animate-spin-slow" />
          <span>{getModelLabel(selectedModel)}</span>
        </div>

        {/* User Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger className="relative h-9 w-9 rounded-full cursor-pointer hover:bg-muted flex items-center justify-center border-none outline-none">
            <Avatar className="h-9 w-9 border border-border">
              <AvatarFallback className="bg-muted text-muted-foreground text-sm font-semibold">
                AC
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-60 p-1.5 border border-border bg-popover rounded-xl shadow-md select-none" align="end">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal p-3 pb-2.5">
                <div className="flex flex-col space-y-1.5">
                  <p className="text-sm font-bold text-foreground leading-none">Researcher Account</p>
                  <p className="text-xs text-muted-foreground font-mono truncate leading-none mt-1 select-all">
                    {apiKey ? `${apiKey.substring(0, 8)}...` : 'No API Key'}
                  </p>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="my-1" />
            
            <DropdownMenuItem 
              onClick={() => {
                setIsNavigating(true);
                router.push('/settings');
              }} 
              className="flex items-center gap-2.5 py-2.5 px-3.5 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-lg cursor-pointer hover:bg-muted/60 transition-colors focus:bg-muted/60 outline-none"
            >
              <Settings size={15} className="text-muted-foreground/80" />
              <span>Settings</span>
            </DropdownMenuItem>

            <DropdownMenuItem 
              onClick={handleClearHistory} 
              className="flex items-center gap-2.5 py-2.5 px-3.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-350 rounded-lg cursor-pointer hover:bg-rose-500/10 focus:bg-rose-500/10 transition-colors outline-none"
            >
              <Trash2 size={15} />
              <span>Clear History</span>
            </DropdownMenuItem>

            <DropdownMenuItem 
              onClick={() => {
                toast.info('Snooze v1.0.0. Fully local scientific figure engine.');
              }} 
              className="flex items-center gap-2.5 py-2.5 px-3.5 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-lg cursor-pointer hover:bg-muted/60 transition-colors focus:bg-muted/60 outline-none"
            >
              <Info size={15} className="text-muted-foreground/80" />
              <span>About Snooze</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1" />

            <DropdownMenuItem 
              onClick={handleSignOut} 
              className="flex items-center gap-2.5 py-2.5 px-3.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-350 rounded-lg cursor-pointer hover:bg-rose-500/10 focus:bg-rose-500/10 transition-colors outline-none"
            >
              <LogOut size={15} />
              <span>Sign Out of API</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
