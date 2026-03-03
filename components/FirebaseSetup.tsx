'use client';

import React, { useState, useEffect } from 'react';
import { InfoIcon, Settings2Icon, CheckCircle2Icon, AlertCircleIcon, XIcon } from "lucide-react";

export default function FirebaseSetup() {
  const [isConfigured, setIsConfigured] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [config, setConfig] = useState({
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
    measurementId: ''
  });

  useEffect(() => {
    const checkConfig = () => {
      const hasEnvConfig = !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
      const hasLocalConfig = !!localStorage.getItem('firebase_config_override');
      setIsConfigured(hasEnvConfig || hasLocalConfig);
    };

    checkConfig();
  }, []);

  const handleSave = () => {
    localStorage.setItem('firebase_config_override', JSON.stringify(config));
    window.location.reload();
  };

  const handleClear = () => {
    localStorage.removeItem('firebase_config_override');
    window.location.reload();
  };

  if (isConfigured && !showSetup) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button 
          onClick={() => setShowSetup(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium bg-white/80 backdrop-blur-sm border border-slate-200 rounded-full shadow-sm hover:bg-white transition-all"
        >
          <Settings2Icon className="w-4 h-4 text-slate-600" />
          <span className="text-slate-700">Firebase Config</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Firebase Setup</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your Firebase project configuration to enable real-time features.
            </p>
          </div>
          <button 
            onClick={() => setShowSetup(false)}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          >
            <XIcon className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {!isConfigured && (
            <div className="flex gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-900">
              <AlertCircleIcon className="h-5 w-5 text-red-600 shrink-0" />
              <div>
                <h3 className="font-semibold text-sm">Configuration Required</h3>
                <p className="text-xs text-red-700 mt-0.5">
                  Firebase is not configured. Please enter your API keys below or set them as environment variables.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { id: 'apiKey', label: 'API Key', placeholder: 'AIza...' },
              { id: 'authDomain', label: 'Auth Domain', placeholder: 'project.firebaseapp.com' },
              { id: 'projectId', label: 'Project ID', placeholder: 'project-id' },
              { id: 'storageBucket', label: 'Storage Bucket', placeholder: 'project.appspot.com' },
              { id: 'messagingSenderId', label: 'Messaging Sender ID', placeholder: '123456789' },
              { id: 'appId', label: 'App ID', placeholder: '1:123:web:abc' },
              { id: 'measurementId', label: 'Measurement ID (Optional)', placeholder: 'G-...' },
            ].map((field) => (
              <div key={field.id} className="space-y-1.5">
                <label htmlFor={field.id} className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  {field.label}
                </label>
                <input 
                  id={field.id} 
                  type="text"
                  placeholder={field.placeholder} 
                  value={(config as any)[field.id]} 
                  onChange={(e) => setConfig({...config, [field.id]: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>
            ))}
          </div>

          <div className="flex gap-3 p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
            <InfoIcon className="h-5 w-5 text-indigo-600 shrink-0" />
            <div>
              <h3 className="font-semibold text-sm text-indigo-900">Where to find these?</h3>
              <p className="text-xs text-indigo-700 mt-0.5">
                Go to Firebase Console &gt; Project Settings &gt; General &gt; Your apps. 
                Copy the values from the `firebaseConfig` object.
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button 
            onClick={handleClear} 
            className="text-xs font-medium text-slate-400 hover:text-red-600 transition-colors"
          >
            Clear Local Config
          </button>
          <div className="flex gap-3">
            <button 
              onClick={() => setShowSetup(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={handleSave} 
              className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-md shadow-indigo-200 transition-all"
            >
              <CheckCircle2Icon className="w-4 h-4" />
              Save & Reload
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

