'use client';

import { useState, useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, where, limit } from 'firebase/firestore';
import { MessageCircle, Send, Loader2, Image as ImageIcon, Paperclip } from 'lucide-react';
import Image from 'next/image';
import { compressImage } from '@/lib/utils';

export default function PrivateChatTab() {
  const { friends, activePrivateChatId, setActivePrivateChatId, user } = useStore();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeFriend = friends.find(f => f.id === activePrivateChatId);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!user || !activePrivateChatId) return;

    // Create a unique chat ID for the two users
    const chatId = [user.uid, activePrivateChatId].sort().join('_');
    
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("timestamp", "asc"),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [user, activePrivateChatId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !activePrivateChatId || isSending) return;

    setIsSending(true);
    const chatId = [user.uid, activePrivateChatId].sort().join('_');
    
    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text: newMessage.trim(),
        senderId: user.uid,
        timestamp: serverTimestamp(),
      });
      setNewMessage('');
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setIsSending(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !activePrivateChatId || isSending) return;

    setIsSending(true);
    const chatId = [user.uid, activePrivateChatId].sort().join('_');

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        const compressed = await compressImage(base64, 800, 800, 0.6); // Slightly larger for chat but still small

        await addDoc(collection(db, "chats", chatId, "messages"), {
          image: compressed,
          senderId: user.uid,
          timestamp: serverTimestamp(),
        });
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error sending image:", error);
    } finally {
      setIsSending(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex-1 flex bg-[#313338] overflow-hidden">
      {/* Friends List Sidebar */}
      <div className="w-64 bg-[#2b2d31] border-r border-[#1e1f22] flex flex-col shrink-0">
        <div className="h-12 border-b border-[#1e1f22] flex items-center px-4 shadow-sm shrink-0">
          <h2 className="font-bold text-white">Private Chats</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {friends.length === 0 ? (
            <p className="text-[#949ba4] text-sm p-2 text-center mt-4">Add friends to start chatting.</p>
          ) : (
            friends.map(f => (
              <button
                key={f.id}
                onClick={() => setActivePrivateChatId(f.id)}
                className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg transition-colors ${
                  activePrivateChatId === f.id ? 'bg-[#404249] text-white' : 'text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1]'
                }`}
              >
                {f.avatarUrl && (
                  <Image src={f.avatarUrl} alt="" width={32} height={32} className="rounded-full" unoptimized referrerPolicy="no-referrer" />
                )}
                <span className="font-medium truncate">{f.username}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {!activeFriend ? (
          <div className="flex-1 flex flex-col items-center justify-center text-[#949ba4]">
            <MessageCircle className="w-16 h-16 mb-4 opacity-50" />
            <p>Select a friend to start chatting.</p>
          </div>
        ) : (
          <>
            <div className="h-12 border-b border-[#1e1f22] flex items-center px-4 shadow-sm shrink-0 gap-3">
              {activeFriend.avatarUrl && (
                <Image src={activeFriend.avatarUrl} alt="" width={24} height={24} className="rounded-full" unoptimized referrerPolicy="no-referrer" />
              )}
              <h3 className="font-bold text-white">{activeFriend.username}</h3>
            </div>
            
            <div className="flex-1 p-4 overflow-y-auto flex flex-col custom-scrollbar">
              <div className="text-center mb-8 mt-auto">
                {activeFriend.avatarUrl && (
                  <Image src={activeFriend.avatarUrl} alt="" width={80} height={80} className="rounded-full mx-auto mb-4" unoptimized referrerPolicy="no-referrer" />
                )}
                <h1 className="text-2xl font-bold text-white mb-2">{activeFriend.username}</h1>
                <p className="text-[#949ba4]">This is the beginning of your direct message history with {activeFriend.username}.</p>
              </div>

              <div className="space-y-4">
                {messages.map((msg) => {
                  const isMe = msg.senderId === user?.uid;
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] p-3 rounded-2xl ${
                        isMe ? 'bg-[#5865F2] text-white rounded-tr-none' : 'bg-[#383a40] text-[#dbdee1] rounded-tl-none'
                      }`}>
                        {msg.text && <p className="text-sm">{msg.text}</p>}
                        {msg.image && (
                          <div className="relative aspect-auto max-w-full rounded-lg overflow-hidden mt-1">
                            <Image 
                              src={msg.image} 
                              alt="Sent image" 
                              width={400} 
                              height={400} 
                              className="object-contain w-full h-auto"
                              unoptimized 
                              referrerPolicy="no-referrer" 
                            />
                          </div>
                        )}
                        <span className="text-[10px] opacity-50 mt-1 block">
                          {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Sending...'}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            </div>
            
            <div className="p-4 shrink-0">
              <form onSubmit={handleSendMessage} className="bg-[#383a40] rounded-xl flex items-center px-4 py-3 gap-3">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleImageUpload} 
                />
                <button 
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[#b5bac1] hover:text-white transition-colors"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={`Message @${activeFriend.username}`}
                  className="flex-1 bg-transparent text-[#dbdee1] focus:outline-none"
                />
                <button 
                  type="submit"
                  disabled={!newMessage.trim() || isSending}
                  className="text-[#5865F2] hover:text-[#4752C4] disabled:opacity-50"
                >
                  {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
