'use client';

import { useStore, TabType } from '@/store/useStore';
import { Users, Link as LinkIcon, Settings, LayoutGrid, MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';

export default function Navigation() {
  const { activeTab, setActiveTab } = useStore();

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'friends', label: 'Friends', icon: <Users className="w-6 h-6" /> },
    { id: 'addons', label: 'Addons', icon: <LinkIcon className="w-6 h-6" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-6 h-6" /> },
    { id: 'workspaces', label: 'Workspaces', icon: <LayoutGrid className="w-6 h-6" /> },
    { id: 'private_chat', label: 'Private Chat', icon: <MessageCircle className="w-6 h-6" /> },
  ];

  return (
    <div className="w-full bg-[#1e1f22] border-b border-[#3f4147] flex justify-center py-4 px-6 shrink-0 z-10 relative">
      <div className="flex items-center gap-2 bg-[#2b2d31] p-1.5 rounded-2xl shadow-lg border border-[#3f4147]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center justify-center w-20 h-16 rounded-xl transition-all duration-200 ${
                isActive ? 'text-white' : 'text-[#949ba4] hover:text-[#dbdee1] hover:bg-[#3f4147]/50'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-[#5865F2] rounded-xl"
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                />
              )}
              <div className="relative z-10 flex flex-col items-center gap-1">
                {tab.icon}
                <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
