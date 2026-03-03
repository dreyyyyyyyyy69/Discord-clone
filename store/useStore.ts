import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface UserProfile {
  uid: string;
  username: string;
  avatarUrl: string;
  friendCode: string;
}

export interface Addon {
  id: string;
  name: string;
  url: string;
  iconUrl: string;
  type: 'tool' | 'video' | 'website';
  screenshotUrl?: string;
}

export interface Friend {
  id: string;
  username: string;
  avatarUrl: string;
  friendCode: string;
}

export interface Channel {
  id: string;
  name: string;
  type: 'text' | 'voice' | 'tool';
  bio?: string;
}

export interface Workspace {
  id: string;
  name: string;
  imageUrl: string;
  members: Friend[];
  bots: string[];
  addons: Addon[];
  channels: Channel[];
}

export interface Message {
  id: string;
  text: string;
  senderId: string;
  timestamp: number;
}

export type TabType = 'friends' | 'addons' | 'settings' | 'workspaces' | 'private_chat';

export interface AppState {
  user: any | null;
  setUser: (user: any | null) => void;
  profile: UserProfile | null;
  setProfile: (profile: UserProfile | null) => void;
  
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  
  friends: Friend[];
  setFriends: (friends: Friend[]) => void;
  addFriend: (friend: Friend) => void;
  
  addons: Addon[];
  setAddons: (addons: Addon[]) => void;
  addAddon: (addon: Addon) => void;
  
  workspaces: Workspace[];
  setWorkspaces: (workspaces: Workspace[]) => void;
  addWorkspace: (workspace: Workspace) => void;
  activeWorkspaceId: string | null;
  setActiveWorkspaceId: (id: string | null) => void;
  
  activePrivateChatId: string | null;
  setActivePrivateChatId: (id: string | null) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      profile: null,
      setProfile: (profile) => set({ profile }),
      
      activeTab: 'friends',
      setActiveTab: (tab) => set({ activeTab: tab }),
      
      friends: [],
      setFriends: (friends) => set({ friends }),
      addFriend: (friend) => set((state) => ({ friends: [...state.friends, friend] })),
      
      addons: [],
      setAddons: (addons) => set({ addons }),
      addAddon: (addon) => set((state) => ({ addons: [...state.addons, addon] })),
      
      workspaces: [],
      setWorkspaces: (workspaces) => set({ workspaces }),
      addWorkspace: (workspace) => set((state) => ({ workspaces: [...state.workspaces, workspace] })),
      activeWorkspaceId: null,
      setActiveWorkspaceId: (id) => set({ activeWorkspaceId: id }),
      
      activePrivateChatId: null,
      setActivePrivateChatId: (id) => set({ activePrivateChatId: id }),
    }),
    {
      name: 'ai-hub-storage',
      partialize: (state) => ({ 
        activeTab: state.activeTab,
      }),
    }
  )
);
