import React from 'react';
import { Search, ListChecks, PenTool, Image as ImageIcon, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { AppStatus } from '../App';

interface Props {
  status: AppStatus;
  progressText: string;
}

const steps = [
  { id: 'evaluating', label: '市場調査', icon: Search },
  { id: 'planning', label: '構成作成', icon: ListChecks },
  { id: 'writing', label: '記事執筆', icon: PenTool },
  { id: 'generating_images', label: '画像生成', icon: ImageIcon },
];

export function ProgressStepper({ status, progressText }: Props) {
  if (status === 'idle') return null;

  const getStepIndex = (s: AppStatus) => {
    switch (s) {
      case 'idle': return -1;
      case 'evaluating': return 0;
      case 'planning': return 1;
      case 'writing': return 2;
      case 'generating_images': return 3;
      case 'done': return 4;
      default: return -1;
    }
  };

  const currentIndex = getStepIndex(status);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100 space-y-8"
    >
      <div className="relative max-w-3xl mx-auto px-4 sm:px-8">
        {/* Background Track */}
        <div className="absolute left-0 top-5 w-full h-1 bg-gray-100 rounded-full" />
        
        {/* Active Track */}
        <div
          className="absolute left-0 top-5 h-1 bg-blue-500 rounded-full transition-all duration-700 ease-in-out"
          style={{ width: `${Math.min(100, Math.max(0, (currentIndex / (steps.length - 1)) * 100))}%` }}
        />

        <div className="relative flex justify-between">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === currentIndex;
            const isPast = index < currentIndex;

            return (
              <div key={step.id} className="flex flex-col items-center gap-3 z-10">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                    isActive
                      ? 'bg-blue-600 text-white ring-4 ring-blue-100 scale-110'
                      : isPast
                      ? 'bg-blue-500 text-white'
                      : 'bg-white text-gray-300 border-2 border-gray-200'
                  }`}
                >
                  {isPast ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                </div>
                <span
                  className={`text-xs sm:text-sm font-bold whitespace-nowrap transition-colors duration-300 ${
                    isActive ? 'text-blue-600' : isPast ? 'text-gray-800' : 'text-gray-400'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {status !== 'done' && (
        <div className="flex justify-center">
          <motion.div
            key={progressText}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 text-sm sm:text-base text-blue-800 font-medium bg-blue-50 border border-blue-100 py-3 px-6 rounded-full shadow-sm"
          >
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            {progressText}
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
