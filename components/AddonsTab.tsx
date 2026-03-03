'use client';

import { useState, useRef, useEffect } from 'react';
import { useStore, Addon } from '@/store/useStore';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, onSnapshot, orderBy } from 'firebase/firestore';
import { Link as LinkIcon, Plus, ExternalLink, Sparkles, Youtube, Globe, Bot, Upload, Loader2, Image as ImageIcon, Check } from 'lucide-react';
import Image from 'next/image';
import { GoogleGenAI } from "@google/genai";

export default function AddonsTab() {
  const { addons, setAddons, user } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState<Addon['type']>('tool');
  const [iconUrl, setIconUrl] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | Addon['type']>('all');
  
  const iconInputRef = useRef<HTMLInputElement>(null);
  const screenshotInputRef = useRef<HTMLInputElement>(null);

  // Real-time addons listener
  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, "addons"), orderBy("name", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ads = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Addon));
      setAddons(ads);
    });

    return () => unsubscribe();
  }, [user, setAddons]);

  const generateAIIcon = async () => {
    if (!name.trim()) return;
    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              text: `A professional, high-quality app icon for an AI tool named ${name}. Minimalist, modern, tech-oriented design.`,
            },
          ],
        },
      });
      
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          setIconUrl(`data:image/png;base64,${part.inlineData.data}`);
          break;
        }
      }
    } catch (error) {
      console.error('Error generating icon:', error);
      setIconUrl(`https://picsum.photos/seed/${name}/150/150`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'icon' | 'screenshot') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (target === 'icon') setIconUrl(reader.result as string);
        else setScreenshotUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim() || isSaving) return;

    setIsSaving(true);
    try {
      await addDoc(collection(db, "addons"), {
        name: name.trim(),
        url: url.trim(),
        type,
        iconUrl: iconUrl || `https://picsum.photos/seed/${name}/150/150`,
        screenshotUrl: screenshotUrl || null,
        createdBy: user?.uid,
      });

      setName('');
      setUrl('');
      setType('tool');
      setIconUrl('');
      setScreenshotUrl('');
      setIsAdding(false);
    } catch (error) {
      console.error("Error adding addon:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const filteredAddons = activeCategory === 'all' ? addons : addons.filter(a => a.type === activeCategory);

  return (
    <div className="flex-1 flex flex-col bg-[#313338] p-8 overflow-y-auto">
      <div className="max-w-6xl w-full mx-auto space-y-8">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <LinkIcon className="w-6 h-6 text-[#5865F2]" /> Addons Hub
            </h2>
            <p className="text-[#949ba4] mt-1">Manage AI tools, video links, and websites in one place.</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex bg-[#1e1f22] p-1 rounded-xl border border-[#3f4147]">
              {(['all', 'tool', 'video', 'website'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                    activeCategory === cat ? 'bg-[#404249] text-white shadow-lg' : 'text-[#949ba4] hover:text-[#dbdee1]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button
              onClick={() => setIsAdding(!isAdding)}
              className="bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold px-6 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-[#5865F2]/20"
            >
              {isAdding ? 'Cancel' : <><Plus className="w-5 h-5" /> Add Addon</>}
            </button>
          </div>
        </div>

        {isAdding && (
          <div className="bg-[#2b2d31] p-8 rounded-2xl border border-[#3f4147] animate-in fade-in slide-in-from-top-4 shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#f0b232]" /> Create New Addon
            </h3>
            
            <form onSubmit={handleAdd} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Basic Info */}
                <div className="md:col-span-2 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#b5bac1] uppercase">Type</label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'tool', icon: Bot, label: 'Tool' },
                          { id: 'video', icon: Youtube, label: 'Video' },
                          { id: 'website', icon: Globe, label: 'Web' }
                        ].map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setType(t.id as any)}
                            className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all gap-1 ${
                              type === t.id ? 'bg-[#5865F2]/10 border-[#5865F2] text-white' : 'bg-[#1e1f22] border-[#3f4147] text-[#949ba4] hover:border-[#4b4d54]'
                            }`}
                          >
                            <t.icon className="w-5 h-5" />
                            <span className="text-[10px] font-bold uppercase">{t.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#b5bac1] uppercase">Name</label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. ChatGPT"
                        className="w-full bg-[#1e1f22] text-[#dbdee1] rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#5865F2] border border-[#3f4147]"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#b5bac1] uppercase">URL</label>
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-[#1e1f22] text-[#dbdee1] rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#5865F2] border border-[#3f4147]"
                      required
                    />
                  </div>
                </div>

                {/* Icon Selection */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#b5bac1] uppercase">Icon / Profile</label>
                  <div className="bg-[#1e1f22] rounded-xl border border-[#3f4147] p-4 flex flex-col items-center gap-4">
                    <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#3f4147] bg-[#2b2d31]">
                      {iconUrl ? (
                        <Image src={iconUrl} alt="Icon" fill className="object-cover" unoptimized referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#4b4d54]">
                          <ImageIcon className="w-8 h-8" />
                        </div>
                      )}
                      {isGenerating && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 text-white animate-spin" />
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 w-full">
                      <button
                        type="button"
                        onClick={() => iconInputRef.current?.click()}
                        className="flex-1 bg-[#2b2d31] hover:bg-[#35373c] text-white text-[10px] font-bold uppercase py-2 rounded-lg border border-[#3f4147] flex items-center justify-center gap-1"
                      >
                        <Upload className="w-3 h-3" /> Upload
                        <input type="file" ref={iconInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'icon')} />
                      </button>
                      {type === 'tool' && (
                        <button
                          type="button"
                          onClick={generateAIIcon}
                          disabled={isGenerating || !name.trim()}
                          className="flex-1 bg-[#5865F2]/10 hover:bg-[#5865F2]/20 text-[#5865F2] text-[10px] font-bold uppercase py-2 rounded-lg border border-[#5865F2]/30 flex items-center justify-center gap-1 disabled:opacity-50"
                        >
                          <Sparkles className="w-3 h-3" /> AI Gen
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Screenshot Upload (for tools/websites) */}
              {(type === 'tool' || type === 'website') && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#b5bac1] uppercase">Demo Screenshot</label>
                  <div 
                    onClick={() => screenshotInputRef.current?.click()}
                    className="w-full h-40 bg-[#1e1f22] rounded-xl border-2 border-dashed border-[#3f4147] hover:border-[#5865F2] transition-all flex flex-col items-center justify-center cursor-pointer overflow-hidden relative group"
                  >
                    {screenshotUrl ? (
                      <Image src={screenshotUrl} alt="Screenshot" fill className="object-cover opacity-60 group-hover:opacity-100 transition-opacity" unoptimized referrerPolicy="no-referrer" />
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-[#4b4d54] mb-2" />
                        <span className="text-sm text-[#949ba4]">Click to upload a demo screenshot</span>
                      </>
                    )}
                    <input type="file" ref={screenshotInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'screenshot')} />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-4">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-6 py-3 text-white font-bold hover:underline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !name.trim() || !url.trim()}
                  className="bg-[#23a559] hover:bg-[#1d8a4a] text-white font-bold px-10 py-3 rounded-xl transition-all shadow-lg shadow-[#23a559]/20 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Save Addon'}
                </button>
              </div>
            </form>
          </div>
        )}

        {filteredAddons.length === 0 ? (
          <div className="text-center py-20 bg-[#2b2d31] rounded-2xl border border-[#3f4147] border-dashed">
            <div className="w-24 h-24 bg-[#1e1f22] rounded-2xl flex items-center justify-center mx-auto mb-6 rotate-12">
              <LinkIcon className="w-12 h-12 text-[#5865F2]" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No addons found</h3>
            <p className="text-[#949ba4] max-w-md mx-auto">
              {activeCategory === 'all' ? 'Start by adding your favorite AI tools, videos, or websites.' : `You haven't added any ${activeCategory}s yet.`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredAddons.map((addon) => (
              <div
                key={addon.id}
                className="bg-[#2b2d31] rounded-2xl border border-[#3f4147] overflow-hidden hover:border-[#5865F2] hover:shadow-2xl hover:shadow-[#5865F2]/10 transition-all group flex flex-col h-full"
              >
                {/* Header/Screenshot */}
                <div className="h-32 bg-[#1e1f22] relative flex items-center justify-center overflow-hidden">
                  {addon.screenshotUrl ? (
                    <Image src={addon.screenshotUrl} alt="Screenshot" fill className="object-cover opacity-40 group-hover:opacity-60 transition-opacity" unoptimized referrerPolicy="no-referrer" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#5865F2]/20 to-[#eb459e]/20" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#2b2d31] to-transparent" />
                  
                  {/* Icon */}
                  <div className="relative z-10 w-16 h-16 rounded-2xl overflow-hidden border-4 border-[#2b2d31] shadow-2xl group-hover:scale-110 transition-transform">
                    {addon.iconUrl && (
                      <Image src={addon.iconUrl} alt={addon.name} fill className="object-cover" unoptimized referrerPolicy="no-referrer" />
                    )}
                  </div>
                  
                  {/* Type Badge */}
                  <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg flex items-center gap-1 border border-white/10">
                    {addon.type === 'tool' ? <Bot className="w-3 h-3 text-[#5865F2]" /> : addon.type === 'video' ? <Youtube className="w-3 h-3 text-[#f23f43]" /> : <Globe className="w-3 h-3 text-[#23a559]" />}
                    <span className="text-[10px] font-bold uppercase text-white">{addon.type}</span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h4 className="text-white font-bold text-lg mb-1 truncate group-hover:text-[#5865F2] transition-colors">{addon.name}</h4>
                  <p className="text-[#949ba4] text-xs truncate mb-4 font-mono">{addon.url}</p>
                  
                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-[#3f4147]">
                    <a
                      href={addon.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm font-bold text-[#5865F2] hover:text-[#4752C4] transition-colors"
                    >
                      Open <ExternalLink className="w-4 h-4" />
                    </a>
                    {addon.screenshotUrl && (
                      <div className="flex items-center gap-1 text-[10px] font-bold text-[#23a559] uppercase">
                        <Check className="w-3 h-3" /> Demo Ready
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

