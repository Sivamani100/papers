"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from "@/lib/store";
import WelcomeStep from '@/components/onboarding/WelcomeStep';
import ApiKeyStep from '@/components/onboarding/ApiKeyStep';
import TestStep from '@/components/onboarding/TestStep';
import TitleBar from '@/components/layout/TitleBar';

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const router = useRouter();
  const initStore = useStore((state) => state.initStore);
  const isOnboarded = useStore((state) => state.isOnboarded);
  const setOnboarded = useStore((state) => state.setOnboarded);

  // Initialize store and check if already onboarded
  useEffect(() => {
    const checkOnboarded = async () => {
      await initStore();
    };
    checkOnboarded();
  }, [initStore]);

  // Redirect to home if already onboarded
  useEffect(() => {
    if (isOnboarded) {
      router.push('/');
    }
  }, [isOnboarded, router]);

  const handleFinish = async () => {
    await setOnboarded(true);
    router.push('/');
  };

  return (
    <div className="flex flex-col min-h-screen w-full bg-background overflow-hidden">
      <TitleBar />
      <main className="flex-1 relative flex flex-col items-center justify-center p-6 select-none overflow-y-auto w-full">
        {/* Subtle Dot Grid Pattern */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-40 bg-[radial-gradient(var(--border)_1.5px,transparent_1.5px)] [background-size:24px_24px]" 
          aria-hidden="true"
        />

      <div className="w-full max-w-3xl z-10 space-y-8 py-10">
        {/* Step Indicators */}
        <div className="flex items-center justify-center gap-6">
          <div className="flex items-center gap-2">
            <span className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-semibold ${step >= 1 ? 'bg-blue-600 text-white shadow-sm' : 'bg-muted text-muted-foreground'}`}>
              1
            </span>
            <span className={`text-xs font-medium ${step === 1 ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>Welcome</span>
          </div>
          
          <div className={`w-8 h-[1px] ${step > 1 ? 'bg-blue-600' : 'bg-border'}`} />

          <div className="flex items-center gap-2">
            <span className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-semibold ${step >= 2 ? 'bg-blue-600 text-white shadow-sm' : 'bg-muted text-muted-foreground'}`}>
              2
            </span>
            <span className={`text-xs font-medium ${step === 2 ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>API Setup</span>
          </div>

          <div className={`w-8 h-[1px] ${step > 2 ? 'bg-blue-600' : 'bg-border'}`} />

          <div className="flex items-center gap-2">
            <span className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-semibold ${step >= 3 ? 'bg-blue-600 text-white shadow-sm' : 'bg-muted text-muted-foreground'}`}>
              3
            </span>
            <span className={`text-xs font-medium ${step === 3 ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>Environment</span>
          </div>
        </div>

        {/* Wizard Step Renders */}
        {step === 1 && <WelcomeStep onNext={() => setStep(2)} />}
        {step === 2 && <ApiKeyStep onNext={() => setStep(3)} onBack={() => setStep(1)} />}
        {step === 3 && <TestStep onFinish={handleFinish} onBack={() => setStep(2)} />}
      </div>
      </main>
    </div>
  );
}
