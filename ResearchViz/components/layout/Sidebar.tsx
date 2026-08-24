"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useStore } from "@/lib/store";
import { toast } from 'sonner';
import { 
  LayoutDashboard, 
  Image, 
  Clock, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  Sun, 
  Moon,
  ChevronsUpDown,
  Plus,
  Sparkles,
  MessageSquare,
  BookOpen
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@/components/ui/tooltip";

interface NavItem {
  icon: any;
  name: string;
  href: string;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isExpanded, setIsExpanded] = useState(true);
  
  const defaultTheme = useStore((state) => state.defaultTheme);
  const updateSettings = useStore((state) => state.updateSettings);
  const resetCurrentGeneration = useStore((state) => state.resetCurrentGeneration);
  const setIsNavigating = useStore((state) => state.setIsNavigating);

  const handleNewFigure = () => {
    resetCurrentGeneration();
    toast.success('Started a new scientific figure session');
    setIsNavigating(true);
    router.push('/');
  };

  const handleNavClick = (href: string) => {
    if (pathname !== href) {
      setIsNavigating(true);
    }
  };

  const mainNavItems: NavItem[] = [
    { icon: LayoutDashboard, name: 'Dashboard', href: '/' },
    { icon: Sparkles, name: 'My Preferences', href: '/preferences' },
    { icon: MessageSquare, name: 'Paper Chat', href: '/chat' },
    { icon: BookOpen, name: 'Idea to Paper', href: '/idea-to-paper' },
    { icon: Image, name: 'Gallery', href: '/gallery' },
    { icon: Clock, name: 'History', href: '/history' },
  ];

  const supportNavItems: NavItem[] = [
    { icon: Settings, name: 'Settings', href: '/settings' },
  ];

  const handleThemeChange = async (theme: 'academic' | 'academic-dark') => {
    await updateSettings({ defaultTheme: theme });
    toast.success(`Theme updated to ${theme === 'academic' ? 'Light' : 'Dark'} mode`);
  };

  const renderItem = (item: NavItem) => {
    const isActive = pathname === item.href;
    const IconComponent = item.icon;

    const content = (
      <Link
        href={item.href}
        onClick={() => handleNavClick(item.href)}
        className={`rounded-lg flex items-center transition-all text-sm font-semibold ${
          isActive
            ? 'bg-muted text-foreground shadow-xs font-bold'
            : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
        } ${isExpanded ? 'w-full pl-[6px] pr-3 py-1.5 gap-3' : 'justify-center w-10 h-10 p-0'}`}
      >
        <div className="w-10 h-10 flex items-center justify-center shrink-0">
          <IconComponent
            size={18}
            className={`${isActive ? 'text-foreground' : 'text-muted-foreground/80'} shrink-0`}
            strokeWidth={isActive ? 2.0 : 1.5}
          />
        </div>
        {isExpanded && <span className="whitespace-nowrap truncate">{item.name}</span>}
      </Link>
    );

    if (!isExpanded) {
      return (
        <Tooltip key={item.name}>
          <TooltipTrigger asChild>
            {content}
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={10} className="bg-popover text-popover-foreground border border-border font-medium">
            {item.name}
          </TooltipContent>
        </Tooltip>
      );
    }

    return <React.Fragment key={item.name}>{content}</React.Fragment>;
  };

  const renderGroup = (label: string, items: NavItem[]) => {
    return (
      <div className="w-full space-y-1">
        {isExpanded ? (
          <span className="text-[10px] font-bold text-muted-foreground/60 tracking-wider uppercase px-4 mb-2 block">
            {label}
          </span>
        ) : (
          <div className="w-full flex justify-center py-1">
            <div className="w-8 h-[1px] bg-border" />
          </div>
        )}
        <div className={`flex flex-col gap-1 w-full ${isExpanded ? 'px-3' : 'items-center px-1'}`}>
          {items.map(renderItem)}
        </div>
      </div>
    );
  };

  const renderThemeSwitcher = () => {
    const isDark = defaultTheme === 'academic-dark';
    
    if (isExpanded) {
      return (
        <div className="px-3 w-full mt-2">
          <div className="bg-muted p-1 rounded-xl flex items-center w-full text-xs font-semibold select-none border border-border/50">
            <button
              type="button"
              onClick={() => handleThemeChange('academic')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-all cursor-pointer text-xs font-medium ${
                !isDark
                  ? 'bg-card text-foreground shadow-xs border border-border/20'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Sun size={13} className={!isDark ? 'text-foreground' : 'text-muted-foreground'} strokeWidth={1.8} />
              Light
            </button>
            <button
              type="button"
              onClick={() => handleThemeChange('academic-dark')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-all cursor-pointer text-xs font-medium ${
                isDark
                  ? 'bg-card text-foreground shadow-xs border border-border/20'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Moon size={13} className={isDark ? 'text-foreground' : 'text-muted-foreground'} strokeWidth={1.8} />
              Dark
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full flex justify-center mt-2 px-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => handleThemeChange(isDark ? 'academic' : 'academic-dark')}
              className="w-10 h-10 flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer shadow-xs"
            >
              {isDark ? <Moon size={15} className="text-foreground" strokeWidth={1.8} /> : <Sun size={15} className="text-foreground" strokeWidth={1.8} />}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={10} className="bg-popover text-popover-foreground border border-border font-medium">
            Toggle {isDark ? 'Light' : 'Dark'} Mode
          </TooltipContent>
        </Tooltip>
      </div>
    );
  };

  return (
    <aside className={`h-screen bg-card border-r border-border flex flex-col py-5 justify-between shrink-0 select-none transition-all duration-300 ease-in-out ${
      isExpanded ? 'w-[240px]' : 'w-[76px]'
    }`}>
      {/* Top Section: Logo & Toggle */}
      <div className="flex flex-col items-center w-full gap-6 shrink-0">
        <div className={`flex items-center justify-between w-full shrink-0 ${isExpanded ? 'px-4' : 'justify-center'}`}>
          <div className="flex items-center gap-2.5 overflow-hidden">
            {/* Dark Logo SVG */}
            <div className="flex items-center justify-center w-9 h-9 bg-black border border-border rounded-xl shrink-0 shadow-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <g transform="translate(-1, 2) scale(0.9)">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </g>
                <path d="M19 3h3l-3 4h3" strokeWidth="2" />
                <path d="M15 7h2.5l-2.5 3h2.5" strokeWidth="1.6" />
                <path d="M11 11h2l-2 2.5h2" strokeWidth="1.2" />
              </svg>
            </div>
            {isExpanded && (
              <span className="font-sans font-bold text-foreground text-sm tracking-tight whitespace-nowrap">
                snooze
              </span>
            )}
          </div>
          
          {isExpanded && (
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        {/* Expand Trigger in Collapsed Mode */}
        {!isExpanded && (
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer border border-border shadow-xs animate-in fade-in"
          >
            <ChevronRight size={16} />
          </button>
        )}

        {/* New Figure Button */}
        {isExpanded ? (
          <div className="w-full px-3 animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={handleNewFigure}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-all hover:scale-[1.02] duration-150"
            >
              <Plus size={15} className="text-white" strokeWidth={2.2} />
              New Figure
            </button>
          </div>
        ) : (
          <div className="w-full flex justify-center px-1 animate-in fade-in zoom-in-95 duration-200">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleNewFigure}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer transition-all hover:scale-105 duration-150"
                >
                  <Plus size={18} className="text-white" strokeWidth={2.4} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={10} className="bg-popover text-popover-foreground border border-border font-medium">
                New Figure
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Navigation Categories */}
        <div className="flex flex-col gap-6 w-full mt-2">
          {renderGroup('Main', mainNavItems)}
          {renderGroup('Support', supportNavItems)}
        </div>
      </div>

      {/* Bottom Section: Theme & Profile Card */}
      <div className="flex flex-col items-center w-full gap-4 shrink-0">
        {renderThemeSwitcher()}

        {/* User Profile Card */}
        <div className={`w-full ${isExpanded ? 'px-3' : 'px-1 flex justify-center'} pt-3 border-t border-border`}>
          {isExpanded ? (
            <Link
              href="/settings"
              onClick={() => handleNavClick('/settings')}
              className="flex items-center justify-between w-full p-2 hover:bg-muted rounded-xl transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                {/* Academic Avatar with Light Ring and Dark Circle */}
                <div className="relative w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-100/50 dark:border-blue-900/40 flex items-center justify-center shrink-0">
                  <div className="w-7.5 h-7.5 rounded-full bg-[#1E293B] dark:bg-slate-800 text-white flex items-center justify-center font-sans font-bold text-[11px] shadow-sm select-none">
                    AC
                  </div>
                </div>
                <div className="flex flex-col overflow-hidden text-left">
                  <span className="text-xs font-bold text-foreground truncate leading-tight">
                    Dr. Alex Carter
                  </span>
                  <span className="text-[10px] text-muted-foreground truncate leading-none mt-0.5 font-medium">
                    Principal Investigator
                  </span>
                </div>
              </div>
              <ChevronsUpDown size={14} className="text-muted-foreground shrink-0 ml-1" />
            </Link>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href="/settings"
                  onClick={() => handleNavClick('/settings')}
                  className="relative w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40 flex items-center justify-center shrink-0 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all cursor-pointer shadow-xs"
                >
                  <div className="w-8 h-8 rounded-full bg-[#1E293B] dark:bg-slate-800 text-white flex items-center justify-center font-sans font-bold text-[11px] shadow-sm select-none">
                    AC
                  </div>
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={10} className="bg-popover text-popover-foreground border border-border font-medium">
                Profile & Settings
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </aside>
  );
}
