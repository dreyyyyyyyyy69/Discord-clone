'use client';

import { useState, useRef, useEffect } from 'react';
import { useStore, Workspace, Channel } from '@/store/useStore';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, setDoc, limit } from 'firebase/firestore';
import { LayoutGrid, Plus, Hash, Mic, Bot, Link as LinkIcon, Users, Video, Phone, Upload, Sparkles, Loader2, Image as ImageIcon, X, Settings2, Send, User } from 'lucide-react';
import Image from 'next/image';
import { GoogleGenAI } from "@google/genai";
import { compressImage } from '@/lib/utils';

export default function WorkspacesTab() {
  const { workspaces, setWorkspaces, activeWorkspaceId, setActiveWorkspaceId, friends, addons, user, profile } = useStore();
  const [isCreating, setIsCreating] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [wsImageUrl, setWsImageUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [customChannels, setCustomChannels] = useState<{name: string, type: Channel['type']}[]>([]);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelType, setNewChannelType] = useState<Channel['type']>('text');
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [showMobileMembers, setShowMobileMembers] = useState(false);
  
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatFileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch workspaces real-time
  useEffect(() => {
    if (!user) return;
    
    const q = query(collection(db, "workspaces"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ws = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Workspace));
      setWorkspaces(ws);
    });

    return () => unsubscribe();
  }, [user, setWorkspaces]);

  const activeWorkspace = workspaces.find(w => w.id === activeWorkspaceId);
  const activeChannel = activeWorkspace?.channels.find(c => c.id === activeChannelId) || activeWorkspace?.channels[0];

  // Fetch channel messages real-time
  useEffect(() => {
    if (!activeWorkspaceId || !activeChannel) return;

    const q = query(
      collection(db, "workspaces", activeWorkspaceId, "channels", activeChannel.id, "messages"),
      orderBy("timestamp", "asc"),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [activeWorkspaceId, activeChannel]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !activeWorkspaceId || !activeChannel || isSending) return;

    setIsSending(true);
    try {
      await addDoc(collection(db, "workspaces", activeWorkspaceId, "channels", activeChannel.id, "messages"), {
        text: newMessage.trim(),
        senderId: user.uid,
        senderName: profile?.username || 'Unknown',
        senderAvatar: profile?.avatarUrl || '',
        timestamp: serverTimestamp(),
      });
      setNewMessage('');
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setIsSending(false);
    }
  };

  const handleChatImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !activeWorkspaceId || !activeChannel || isSending) return;

    setIsSending(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        const compressed = await compressImage(base64, 800, 800, 0.6);

        await addDoc(collection(db, "workspaces", activeWorkspaceId, "channels", activeChannel.id, "messages"), {
          image: compressed,
          senderId: user.uid,
          senderName: profile?.username || 'Unknown',
          senderAvatar: profile?.avatarUrl || '',
          timestamp: serverTimestamp(),
        });
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error sending chat image:", error);
    } finally {
      setIsSending(false);
      if (chatFileInputRef.current) chatFileInputRef.current.value = '';
    }
  };

  const generateAIWorkspaceImage = async () => {
    if (!newWsName.trim()) return;
    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              text: `A professional, high-quality workspace banner or logo for a community named ${newWsName}. Abstract, modern, collaborative theme.`,
            },
          ],
        },
      });
      
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64 = `data:image/png;base64,${part.inlineData.data}`;
          const compressed = await compressImage(base64, 800, 400, 0.6);
          setWsImageUrl(compressed);
          break;
        }
      }
    } catch (error) {
      console.error('Error generating image:', error);
      setWsImageUrl(`https://picsum.photos/seed/${newWsName}/400/200`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        const compressed = await compressImage(base64, 800, 400, 0.6);
        setWsImageUrl(compressed);
      };
      reader.readAsDataURL(file);
    }
  };

  const addCustomChannel = () => {
    if (!newChannelName.trim()) return;
    setCustomChannels([...customChannels, { name: newChannelName.trim().toLowerCase().replace(/\s+/g, '-'), type: newChannelType }]);
    setNewChannelName('');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim() || !user) return;

    const wsFriends = friends.filter(f => selectedFriends.includes(f.id));
    const wsAddons = addons.filter(a => selectedAddons.includes(a.id));

    const defaultChannels: Channel[] = [
      { id: 'general', name: 'general', type: 'text' },
      { id: 'voice-lounge', name: 'Voice Lounge', type: 'voice' },
      { id: 'ai-tools', name: 'AI Tools', type: 'tool', bio: 'Default channel for AI tools' },
      ...customChannels.map((c, idx) => ({ id: `custom-${idx}-${Date.now()}`, name: c.name, type: c.type }))
    ];

    const newWs: Workspace = {
      id: Date.now().toString(),
      name: newWsName.trim(),
      imageUrl: wsImageUrl || `https://picsum.photos/seed/${newWsName}/400/200`,
      members: [profile as any, ...wsFriends],
      bots: ['HelperBot', 'MusicBot'],
      addons: wsAddons,
      channels: defaultChannels,
    };

    try {
      await setDoc(doc(db, "workspaces", newWs.id), newWs);
      setIsCreating(false);
      setNewWsName('');
      setWsImageUrl('');
      setSelectedFriends([]);
      setSelectedAddons([]);
      setCustomChannels([]);
      setActiveWorkspaceId(newWs.id);
    } catch (error) {
      console.error("Error creating workspace:", error);
    }
  };

  if (isCreating) {
    return (
      <div className="flex-1 bg-[#313338] p-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto bg-[#2b2d31] p-8 rounded-2xl border border-[#3f4147] shadow-2xl">
          <h2 className="text-2xl font-bold text-white mb-8 flex items-center gap-2">
            <Plus className="w-6 h-6 text-[#5865F2]" /> Create Your Workspace
          </h2>
          
          <form onSubmit={handleCreate} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Left Column: Identity */}
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-[#b5bac1] uppercase mb-2">Workspace Name</label>
                  <input
                    type="text"
                    value={newWsName}
                    onChange={(e) => setNewWsName(e.target.value)}
                    className="w-full bg-[#1e1f22] text-[#dbdee1] rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-[#5865F2] border border-[#3f4147] text-lg"
                    placeholder="Enter workspace name..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#b5bac1] uppercase mb-2">Workspace Image</label>
                  <div className="relative h-40 bg-[#1e1f22] rounded-xl border-2 border-dashed border-[#3f4147] overflow-hidden group">
                    {wsImageUrl ? (
                      <Image src={wsImageUrl} alt="Workspace" fill className="object-cover" unoptimized referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#4b4d54]">
                        <ImageIcon className="w-10 h-10 mb-2" />
                        <span className="text-xs font-bold uppercase">Upload or Generate</span>
                      </div>
                    )}
                    {isGenerating && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <Loader2 className="w-8 h-8 text-white animate-spin" />
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 bg-black/60 hover:bg-black/80 text-white rounded-lg backdrop-blur-md border border-white/10 transition-all"
                      >
                        <Upload className="w-4 h-4" />
                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                      </button>
                      <button
                        type="button"
                        onClick={generateAIWorkspaceImage}
                        disabled={isGenerating || !newWsName.trim()}
                        className="p-2 bg-[#5865F2]/60 hover:bg-[#5865F2]/80 text-white rounded-lg backdrop-blur-md border border-white/10 transition-all disabled:opacity-50"
                      >
                        <Sparkles className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#b5bac1] uppercase mb-2">Add Friends</label>
                  <div className="bg-[#1e1f22] border border-[#3f4147] rounded-xl p-3 max-h-48 overflow-y-auto space-y-2 custom-scrollbar">
                    {friends.length === 0 ? <p className="text-[#949ba4] p-2 text-sm italic">No friends to add.</p> : friends.map(f => (
                      <label key={f.id} className="flex items-center gap-3 p-2 hover:bg-[#2b2d31] rounded-lg cursor-pointer transition-colors">
                        <input 
                          type="checkbox" 
                          checked={selectedFriends.includes(f.id)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedFriends([...selectedFriends, f.id]);
                            else setSelectedFriends(selectedFriends.filter(id => id !== f.id));
                          }}
                          className="w-5 h-5 rounded-lg border-[#3f4147] text-[#5865F2] focus:ring-[#5865F2] bg-[#313338]"
                        />
                        {f.avatarUrl && (
                          <Image src={f.avatarUrl} alt="" width={28} height={28} className="rounded-full" unoptimized referrerPolicy="no-referrer" />
                        )}
                        <span className="text-[#dbdee1] font-medium">{f.username}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Channels & Tools */}
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-[#b5bac1] uppercase mb-2">Custom Channels</label>
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <div className="flex-1 relative">
                        <input
                          type="text"
                          value={newChannelName}
                          onChange={(e) => setNewChannelName(e.target.value)}
                          placeholder="new-channel"
                          className="w-full bg-[#1e1f22] text-[#dbdee1] rounded-xl pl-10 pr-4 py-2 focus:outline-none border border-[#3f4147]"
                        />
                        <Hash className="w-4 h-4 text-[#949ba4] absolute left-3 top-2.5" />
                      </div>
                      <select 
                        value={newChannelType}
                        onChange={(e) => setNewChannelType(e.target.value as any)}
                        className="bg-[#1e1f22] text-[#dbdee1] rounded-xl px-2 border border-[#3f4147] text-sm"
                      >
                        <option value="text">Text</option>
                        <option value="voice">Voice</option>
                      </select>
                      <button 
                        type="button"
                        onClick={addCustomChannel}
                        className="bg-[#5865F2] text-white p-2 rounded-xl hover:bg-[#4752C4]"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      <span className="bg-[#404249] text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                        <Hash className="w-3 h-3" /> general
                      </span>
                      <span className="bg-[#404249] text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                        <Mic className="w-3 h-3" /> Voice Lounge
                      </span>
                      <span className="bg-[#404249] text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                        <Bot className="w-3 h-3" /> AI Tools
                      </span>
                      {customChannels.map((c, i) => (
                        <span key={i} className="bg-[#5865F2]/20 text-[#5865F2] border border-[#5865F2]/30 px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 group">
                          {c.type === 'text' ? <Hash className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                          {c.name}
                          <button onClick={() => setCustomChannels(customChannels.filter((_, idx) => idx !== i))} className="hover:text-red-500">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#b5bac1] uppercase mb-2">Share AI Tools</label>
                  <div className="bg-[#1e1f22] border border-[#3f4147] rounded-xl p-3 max-h-48 overflow-y-auto space-y-2 custom-scrollbar">
                    {addons.length === 0 ? <p className="text-[#949ba4] p-2 text-sm italic">No addons available.</p> : addons.map(a => (
                      <label key={a.id} className="flex items-center gap-3 p-2 hover:bg-[#2b2d31] rounded-lg cursor-pointer transition-colors">
                        <input 
                          type="checkbox" 
                          checked={selectedAddons.includes(a.id)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedAddons([...selectedAddons, a.id]);
                            else setSelectedAddons(selectedAddons.filter(id => id !== a.id));
                          }}
                          className="w-5 h-5 rounded-lg border-[#3f4147] text-[#5865F2] focus:ring-[#5865F2] bg-[#313338]"
                        />
                        {a.iconUrl && (
                          <Image src={a.iconUrl} alt="" width={28} height={28} className="rounded-lg" unoptimized referrerPolicy="no-referrer" />
                        )}
                        <span className="text-[#dbdee1] font-medium">{a.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-6 border-t border-[#3f4147]">
              <button type="button" onClick={() => setIsCreating(false)} className="flex-1 py-4 text-white font-bold hover:underline">Cancel</button>
              <button type="submit" className="flex-1 bg-[#23a559] hover:bg-[#1d8a4a] text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-[#23a559]/20">Create Workspace</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (!activeWorkspaceId || !activeWorkspace) {
    return (
      <div className="flex-1 flex bg-[#313338]">
        <div className="w-72 bg-[#2b2d31] border-r border-[#1e1f22] p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-[#949ba4] uppercase tracking-wider">Your Workspaces</h3>
            <button 
              onClick={() => setIsCreating(true)}
              className="p-1.5 bg-[#5865F2] text-white rounded-lg hover:bg-[#4752C4] transition-all"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2 overflow-y-auto custom-scrollbar pr-2">
            {workspaces.map(ws => (
              <button 
                key={ws.id}
                onClick={() => setActiveWorkspaceId(ws.id)}
                className="w-full flex items-center gap-3 p-2 rounded-xl text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1] transition-all group"
              >
                <div className="relative w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-[#3f4147]">
                  {ws.imageUrl && (
                    <Image src={ws.imageUrl} alt="" fill className="object-cover" unoptimized referrerPolicy="no-referrer" />
                  )}
                </div>
                <span className="font-bold truncate text-sm">{ws.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-[#949ba4] p-12">
          <div className="max-w-md text-center">
            <div className="w-24 h-24 bg-[#2b2d31] rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl border border-[#3f4147]">
              <LayoutGrid className="w-12 h-12 text-[#404249]" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Workspace Hub</h2>
            <p className="mb-8">Create collaborative spaces for your friends and AI tools. Share resources and chat in real-time.</p>
            <button 
              onClick={() => setIsCreating(true)}
              className="bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold px-8 py-3 rounded-xl transition-all flex items-center gap-2 mx-auto"
            >
              <Plus className="w-5 h-5" /> Create First Workspace
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex bg-[#313338] overflow-hidden relative">
      {/* Workspace Sidebar */}
      <div className={`
        ${showMobileSidebar ? 'flex' : 'hidden'} 
        md:flex w-64 bg-[#2b2d31] border-r border-[#1e1f22] flex-col shrink-0 z-20
        absolute md:relative inset-y-0 left-0
      `}>
        <div className="relative h-32 shrink-0">
          {activeWorkspace.imageUrl && (
            <Image src={activeWorkspace.imageUrl} alt="" fill className="object-cover opacity-60" unoptimized referrerPolicy="no-referrer" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#2b2d31] to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
            <h2 className="font-bold text-white truncate text-lg drop-shadow-lg">{activeWorkspace.name}</h2>
            <button onClick={() => setActiveWorkspaceId(null)} className="text-[#949ba4] hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-3 space-y-6 custom-scrollbar">
          <div>
            <div className="flex items-center justify-between px-2 mb-2">
              <h3 className="text-xs font-bold text-[#949ba4] uppercase tracking-widest">Channels</h3>
              <Plus className="w-3 h-3 text-[#949ba4] hover:text-white cursor-pointer" />
            </div>
            <div className="space-y-0.5">
              {activeWorkspace.channels.map(c => (
                <button 
                  key={c.id} 
                  onClick={() => {
                    setActiveChannelId(c.id);
                    setShowMobileSidebar(false);
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg transition-all group ${
                    (activeChannelId === c.id || (!activeChannelId && c.id === activeWorkspace.channels[0].id))
                      ? 'bg-[#404249] text-white' 
                      : 'text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1]'
                  }`}
                >
                  {c.type === 'text' ? <Hash className="w-4 h-4 text-[#80848e]" /> : c.type === 'voice' ? <Mic className="w-4 h-4 text-[#80848e]" /> : <Bot className="w-4 h-4 text-[#5865F2]" />}
                  <span className="truncate font-medium">{c.name}</span>
                  <Settings2 className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#949ba4] uppercase px-2 mb-2 tracking-widest">AI Tools</h3>
            <div className="space-y-1">
              {activeWorkspace.addons.length === 0 ? <p className="text-xs text-[#5c5e66] px-2 italic">No tools shared.</p> : activeWorkspace.addons.map(a => (
                <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer" className="w-full flex items-center gap-3 px-2 py-2 rounded-xl text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1] transition-all border border-transparent hover:border-[#3f4147]">
                  {a.iconUrl && (
                    <Image src={a.iconUrl} alt="" width={20} height={20} className="rounded shadow-sm" unoptimized referrerPolicy="no-referrer" />
                  )}
                  <span className="truncate text-sm font-medium">{a.name}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Overlay for mobile sidebar */}
      {showMobileSidebar && (
        <div 
          className="fixed inset-0 bg-black/50 z-10 md:hidden" 
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Workspace Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="h-12 border-b border-[#1e1f22] flex items-center px-4 shadow-sm shrink-0 justify-between bg-[#313338]/50 backdrop-blur-md">
          <div className="flex items-center gap-2 overflow-hidden">
            <button 
              onClick={() => setShowMobileSidebar(true)}
              className="md:hidden p-1 text-[#949ba4] hover:text-white"
            >
              <LayoutGrid className="w-6 h-6" />
            </button>
            {activeChannel?.type === 'text' ? <Hash className="w-6 h-6 text-[#80848e]" /> : activeChannel?.type === 'voice' ? <Mic className="w-6 h-6 text-[#80848e]" /> : <Bot className="w-6 h-6 text-[#5865F2]" />}
            <h3 className="font-bold text-white truncate">{activeChannel?.name || 'general'}</h3>
          </div>
          <div className="flex gap-2 items-center">
            <div className="hidden sm:flex gap-2">
              <button className="text-[#b5bac1] hover:text-white flex items-center gap-2 bg-[#2b2d31] px-4 py-1.5 rounded-xl border border-[#3f4147] text-sm font-bold transition-all hover:bg-[#35373c]">
                <Phone className="w-4 h-4" /> Call
              </button>
              <button className="text-[#b5bac1] hover:text-white flex items-center gap-2 bg-[#5865F2]/20 hover:bg-[#5865F2]/30 px-4 py-1.5 rounded-xl border border-[#5865F2]/30 text-sm font-bold text-[#5865F2] transition-all">
                <Video className="w-4 h-4" /> Screen
              </button>
            </div>
            <button 
              onClick={() => setShowMobileMembers(!showMobileMembers)}
              className="lg:hidden p-1 text-[#949ba4] hover:text-white"
            >
              <Users className="w-6 h-6" />
            </button>
          </div>
        </div>
        
        <div className="flex-1 p-4 md:p-8 overflow-y-auto text-[#dbdee1] custom-scrollbar">
          <div className="max-w-3xl mx-auto">
            <div className="mt-10 md:mt-20 mb-8">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-[#404249] rounded-2xl md:rounded-3xl flex items-center justify-center mb-6 shadow-xl">
                {activeChannel?.type === 'text' ? <Hash className="w-8 h-8 md:w-12 md:h-12 text-white" /> : activeChannel?.type === 'voice' ? <Mic className="w-8 h-8 md:w-12 md:h-12 text-white" /> : <Bot className="w-8 h-8 md:w-12 md:h-12 text-white" />}
              </div>
              <h1 className="text-2xl md:text-4xl font-bold text-white mb-2">Welcome to #{activeChannel?.name}!</h1>
              <p className="text-[#949ba4] text-base md:text-lg">
                {activeChannel?.bio || `This is the beginning of the #${activeChannel?.name} channel.`}
              </p>
            </div>
            
            <div className="h-px bg-[#3f4147] my-8 md:my-12 relative">
              <span className="absolute left-1/2 -translate-x-1/2 -top-3 bg-[#313338] px-4 text-xs font-bold text-[#5c5e66] uppercase tracking-widest">Today</span>
            </div>
            
            {/* Chat messages placeholder */}
            <div className="space-y-6">
              <div className="flex gap-4 p-2 rounded-xl hover:bg-[#2e3035] transition-colors group">
                <div className="w-10 h-10 bg-[#5865F2] rounded-full flex items-center justify-center text-white shrink-0 shadow-lg"><Bot className="w-5 h-5" /></div>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-[#5865F2]">HelperBot</span>
                    <span className="bg-[#5865F2] text-white text-[10px] px-1 rounded font-bold uppercase">Bot</span>
                    <span className="text-xs text-[#5c5e66]">Just now</span>
                  </div>
                  <p className="text-[#dbdee1]">Welcome everyone to {activeWorkspace.name}! I&apos;m here to help you manage this workspace. Type /help to see what I can do.</p>
                </div>
              </div>

              {messages.map((msg) => (
                <div key={msg.id} className="flex gap-4 p-2 rounded-xl hover:bg-[#2e3035] transition-colors group">
                  <div className="relative w-10 h-10 shrink-0">
                    {msg.senderAvatar ? (
                      <Image src={msg.senderAvatar} alt="" fill className="rounded-full object-cover" unoptimized referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full bg-[#5865F2] rounded-full flex items-center justify-center text-white"><User className="w-5 h-5" /></div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-bold text-white hover:underline cursor-pointer">{msg.senderName}</span>
                      <span className="text-xs text-[#5c5e66]">
                        {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Sending...'}
                      </span>
                    </div>
                    {msg.text && <p className="text-[#dbdee1]">{msg.text}</p>}
                    {msg.image && (
                      <div className="relative aspect-auto max-w-full rounded-xl overflow-hidden mt-2 border border-white/5 shadow-lg">
                        <Image 
                          src={msg.image} 
                          alt="Sent image" 
                          width={600} 
                          height={400} 
                          className="object-contain w-full h-auto max-h-[400px]"
                          unoptimized 
                          referrerPolicy="no-referrer" 
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>
        
        <div className="p-4 md:p-6 shrink-0">
          <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto bg-[#383a40] rounded-2xl flex items-center px-4 md:px-6 py-3 md:py-4 gap-4 shadow-2xl border border-white/5">
            <input 
              type="file" 
              ref={chatFileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleChatImageUpload} 
            />
            <Plus 
              className="w-6 h-6 text-[#b5bac1] hover:text-white cursor-pointer shrink-0" 
              onClick={() => chatFileInputRef.current?.click()}
            />
            <input 
              type="text" 
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={`Message #${activeChannel?.name || 'general'}`}
              className="flex-1 bg-transparent text-[#dbdee1] focus:outline-none placeholder:text-[#5c5e66] min-w-0"
            />
            <button type="submit" disabled={!newMessage.trim() || isSending} className="text-[#5865F2] hover:text-[#4752C4] disabled:opacity-50">
              {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </form>
        </div>
      </div>

      {/* Overlay for mobile members */}
      {showMobileMembers && (
        <div 
          className="fixed inset-0 bg-black/50 z-10 lg:hidden" 
          onClick={() => setShowMobileMembers(false)}
        />
      )}

      {/* Members Sidebar */}
      <div className={`
        ${showMobileMembers ? 'flex' : 'hidden'} 
        lg:flex w-64 bg-[#2b2d31] border-l border-[#1e1f22] flex-col shrink-0 z-20
        absolute lg:relative inset-y-0 right-0
      `}>
        <div className="p-4 h-12 border-b border-[#1e1f22] flex items-center shrink-0">
          <h3 className="text-xs font-bold text-[#949ba4] uppercase tracking-widest">Members — {activeWorkspace.members.length + activeWorkspace.bots.length}</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-6 custom-scrollbar">
          <div>
            <h4 className="text-[10px] font-bold text-[#949ba4] uppercase px-2 mb-2 tracking-widest">Online — {activeWorkspace.members.length}</h4>
            <div className="space-y-0.5">
              {activeWorkspace.members.map(m => (
                <div key={m.id} className="flex items-center gap-3 p-2 hover:bg-[#35373c] rounded-xl cursor-pointer transition-all group">
                  <div className="relative shrink-0">
                    {m.avatarUrl && (
                      <Image src={m.avatarUrl} alt="" width={32} height={32} className="rounded-full border border-[#3f4147]" unoptimized referrerPolicy="no-referrer" />
                    )}
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#2b2d31] bg-[#23a559]" />
                  </div>
                  <span className="text-[#dbdee1] font-bold truncate text-sm group-hover:text-white transition-colors">{m.username}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div>
            <h4 className="text-[10px] font-bold text-[#949ba4] uppercase px-2 mb-2 tracking-widest">Bots — {activeWorkspace.bots.length}</h4>
            <div className="space-y-0.5">
              {activeWorkspace.bots.map(b => (
                <div key={b} className="flex items-center gap-3 p-2 hover:bg-[#35373c] rounded-xl cursor-pointer transition-all group">
                  <div className="w-8 h-8 bg-[#5865F2] rounded-full flex items-center justify-center text-white shrink-0 shadow-lg"><Bot className="w-4 h-4" /></div>
                  <span className="text-[#5865F2] font-bold truncate text-sm">{b}</span>
                  <span className="bg-[#5865F2] text-white text-[9px] px-1 rounded font-bold uppercase ml-auto">Bot</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

