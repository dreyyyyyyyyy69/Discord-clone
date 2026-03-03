'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion, onSnapshot, getDoc } from 'firebase/firestore';
import { Search, UserPlus, Check, MessageCircle, Hash, User, Loader2, XCircle } from 'lucide-react';
import Image from 'next/image';

export default function FriendsTab() {
  const { profile, user, setFriends, friends } = useStore();
  const [searchType, setSearchType] = useState<'username' | 'code'>('username');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Real-time friends listener
  useEffect(() => {
    if (!user) return;

    const unsubscribe = onSnapshot(doc(db, "users", user.uid), async (docSnap) => {
      if (docSnap.exists()) {
        const userData = docSnap.data();
        const friendIds = userData.friends || [];
        
        // Fetch friend profiles
        const friendProfiles = await Promise.all(friendIds.map(async (id: string) => {
          const fDoc = await getDoc(doc(db, "users", id));
          return fDoc.exists() ? { id: fDoc.id, ...fDoc.data() } : null;
        }));
        
        setFriends(friendProfiles.filter(p => p !== null) as any);
      }
    });

    return () => unsubscribe();
  }, [user, setFriends]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !user || !profile) return;
    setIsSearching(true);
    setSearchResult(null);

    try {
      const usersRef = collection(db, "users");
      let q;
      if (searchType === 'code') {
        q = query(usersRef, where("friendCode", "==", searchQuery.trim()));
      } else {
        q = query(usersRef, where("username", "==", searchQuery.trim()));
      }

      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        setSearchResult({ message: "User not found.", type: 'error' });
      } else {
        const foundUser = querySnapshot.docs[0];
        const foundUserId = foundUser.id;

        if (foundUserId === user.uid) {
          setSearchResult({ message: "You cannot add yourself.", type: 'error' });
        } else if (friends.some(f => f.id === foundUserId)) {
          setSearchResult({ message: "Already in your friends list.", type: 'error' });
        } else {
          // Add friend (bi-directional for simplicity in this demo, or just one-way)
          await updateDoc(doc(db, "users", user.uid), {
            friends: arrayUnion(foundUserId)
          });
          await updateDoc(doc(db, "users", foundUserId), {
            friends: arrayUnion(user.uid)
          });
          
          setSearchResult({ message: `Added ${foundUser.data().username} as a friend!`, type: 'success' });
          setSearchQuery('');
        }
      }
    } catch (err) {
      console.error(err);
      setSearchResult({ message: "An error occurred.", type: 'error' });
    } finally {
      setIsSearching(false);
      setTimeout(() => setSearchResult(null), 5000);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#313338] p-8 overflow-y-auto">
      <div className="max-w-4xl w-full mx-auto space-y-8">
        
        {/* Search & Add Section */}
        <div className="bg-[#2b2d31] p-6 rounded-2xl border border-[#3f4147]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Add Friend</h2>
              <p className="text-[#949ba4] text-sm">
                Connect with others by their unique username or permanent friend code.
              </p>
            </div>
            <div className="flex bg-[#1e1f22] p-1 rounded-xl border border-[#3f4147]">
              <button
                onClick={() => setSearchType('username')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                  searchType === 'username' ? 'bg-[#5865F2] text-white shadow-lg' : 'text-[#949ba4] hover:text-[#dbdee1]'
                }`}
              >
                <User className="w-4 h-4" /> Username
              </button>
              <button
                onClick={() => setSearchType('code')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                  searchType === 'code' ? 'bg-[#5865F2] text-white shadow-lg' : 'text-[#949ba4] hover:text-[#dbdee1]'
                }`}
              >
                <Hash className="w-4 h-4" /> Friend Code
              </button>
            </div>
          </div>
          
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchType === 'username' ? "Enter username (e.g. alex)" : "Enter Friend Code (e.g. ALEX#A1B2C3D4)"}
                className="w-full bg-[#1e1f22] text-[#dbdee1] rounded-xl pl-12 pr-4 py-4 focus:outline-none focus:ring-2 focus:ring-[#5865F2] border border-[#3f4147] transition-all"
              />
              <Search className="w-6 h-6 text-[#949ba4] absolute left-4 top-4" />
            </div>
            <button
              type="submit"
              disabled={!searchQuery.trim() || isSearching}
              className="bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold px-8 rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-[#5865F2]/20"
            >
              {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />}
              {searchType === 'code' ? 'Add' : 'Request'}
            </button>
          </form>
          
          {searchResult && (
            <div className={`mt-4 p-3 rounded-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-2 border ${
              searchResult.type === 'success' ? 'bg-[#23a559]/20 border-[#23a559] text-[#23a559]' : 'bg-[#f23f43]/20 border-[#f23f43] text-[#f23f43]'
            }`}>
              {searchResult.type === 'success' ? <Check className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
              {searchResult.message}
            </div>
          )}
        </div>

        {/* Friends List */}
        <div>
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            All Friends <span className="bg-[#3f4147] text-[#dbdee1] text-xs px-2 py-0.5 rounded-full">{friends.length}</span>
          </h3>
          
          {friends.length === 0 ? (
            <div className="text-center py-12 bg-[#2b2d31] rounded-2xl border border-[#3f4147] border-dashed">
              <div className="w-20 h-20 bg-[#1e1f22] rounded-full flex items-center justify-center mx-auto mb-4">
                <UserPlus className="w-10 h-10 text-[#5865F2]" />
              </div>
              <p className="text-[#949ba4]">You don&apos;t have any friends yet. Add some above!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {friends.map((friend) => (
                <div key={friend.id} className="bg-[#2b2d31] p-4 rounded-xl border border-[#3f4147] flex items-center gap-4 hover:bg-[#35373c] transition-all cursor-pointer group hover:scale-[1.02] hover:shadow-xl">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 border-[#1e1f22]">
                    {friend.avatarUrl && (
                      <Image src={friend.avatarUrl} alt={friend.username} fill className="object-cover" unoptimized referrerPolicy="no-referrer" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-white font-bold truncate">{friend.username}</h4>
                    <p className="text-[#949ba4] text-xs truncate font-mono">{friend.friendCode}</p>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="w-8 h-8 bg-[#1e1f22] rounded-full flex items-center justify-center text-[#dbdee1] hover:text-white hover:bg-[#5865F2] transition-colors">
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

