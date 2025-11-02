import React, { createContext, useState, useEffect, useContext } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../Firebase/config";

const VoterContext = createContext();

export const useVoterContext = () => {
  const context = useContext(VoterContext);
  if (!context) {
    throw new Error('useVoterContext must be used within a VoterProvider');
  }
  return context;
};

export const VoterProvider = ({ children }) => {
  const [voters, setVoters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    const CACHE_KEY = "voters_cache";
    const CACHE_TIMESTAMP_KEY = "voters_cache_timestamp";
    const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

    const loadFromCache = () => {
      try {
        const timestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
        if (timestamp && Date.now() - parseInt(timestamp) < CACHE_DURATION) {
          const cached = localStorage.getItem(CACHE_KEY);
          if (cached) {
            const data = JSON.parse(cached);
            setVoters(data);
            setLastUpdated(parseInt(timestamp));
            setLoading(false);
            return true;
          }
        }
      } catch (error) {
        console.warn('Failed to load from cache:', error);
      }
      return false;
    };

    const saveToCache = (data) => {
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        localStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString());
      } catch (error) {
        console.warn('Failed to save to cache:', error);
      }
    };

    const fetchVoters = async () => {
      try {
        setLoading(true);
        
        // Try cache first
        if (loadFromCache()) {
          return;
        }

        // Fetch from Firestore
        const snap = await getDocs(collection(db, "voters"));
        const data = snap.docs.map((d) => ({ 
          id: d.id, 
          ...d.data(),
          _cachedAt: Date.now()
        }));
        
        setVoters(data);
        setLastUpdated(Date.now());
        saveToCache(data);
      } catch (error) {
        console.error('Error fetching voters:', error);
        
        // Final fallback to cache even if expired
        try {
          const cached = localStorage.getItem("voters_cache");
          if (cached) {
            setVoters(JSON.parse(cached));
          }
        } catch (cacheError) {
          console.warn('Cache fallback failed:', cacheError);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchVoters();
  }, []);

  const updateVoter = (voterId, updates) => {
    setVoters(prev => prev.map(voter => 
      voter.id === voterId ? { ...voter, ...updates } : voter
    ));
  };

  const addVoters = (newVoters) => {
    setVoters(prev => {
      const existingIds = new Set(prev.map(v => v.id));
      const uniqueNewVoters = newVoters.filter(v => !existingIds.has(v.id));
      return [...prev, ...uniqueNewVoters];
    });
  };

  const value = {
    voters,
    setVoters,
    loading,
    lastUpdated,
    updateVoter,
    addVoters
  };

  return (
    <VoterContext.Provider value={value}>
      {children}
    </VoterContext.Provider>
  );
};