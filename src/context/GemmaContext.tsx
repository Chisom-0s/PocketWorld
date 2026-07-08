import React, { createContext, useContext, useState, useEffect } from 'react';
import { checkGemmaHealth, getGemmaServerUrl, setGemmaServerUrl } from '../services/gemma';
import { dbService } from '../services/db';

export interface GemmaContextType {
  isOnline: boolean;
  modelName: string;
  serverUrl: string;
  checking: boolean;
  checkStatus: () => Promise<void>;
  updateServerUrl: (url: string) => Promise<void>;
}

const GemmaContext = createContext<GemmaContextType | undefined>(undefined);

export const GemmaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOnline, setIsOnline] = useState(false);
  const [modelName, setModelName] = useState('');
  const [serverUrl, setServerUrlState] = useState(getGemmaServerUrl());
  const [checking, setChecking] = useState(true);

  const checkStatus = async () => {
    setChecking(true);
    const health = await checkGemmaHealth();
    setIsOnline(health.isOnline);
    setModelName(health.modelName);
    setChecking(false);
  };

  const updateServerUrl = async (url: string) => {
    setGemmaServerUrl(url);
    setServerUrlState(url);
    await dbService.saveSetting('server_url', url);
    await checkStatus();
  };

  useEffect(() => {
    // Load saved server URL from IndexedDB on mount
    const loadSettings = async () => {
      try {
        const savedUrl = await dbService.getSetting('server_url');
        if (savedUrl) {
          setGemmaServerUrl(savedUrl);
          setServerUrlState(savedUrl);
        }
      } catch (e) {
        console.error('Failed to load saved server URL settings', e);
      }
      await checkStatus();
    };

    loadSettings();

    // Recurring check every 10 seconds
    const interval = setInterval(async () => {
      const health = await checkGemmaHealth();
      setIsOnline(health.isOnline);
      setModelName(health.modelName);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  return (
    <GemmaContext.Provider value={{ isOnline, modelName, serverUrl, checking, checkStatus, updateServerUrl }}>
      {children}
    </GemmaContext.Provider>
  );
};

export const useGemma = () => {
  const context = useContext(GemmaContext);
  if (context === undefined) {
    throw new Error('useGemma must be used within a GemmaProvider');
  }
  return context;
};
