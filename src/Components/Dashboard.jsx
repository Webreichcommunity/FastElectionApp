import React, { useState, useEffect, useCallback, useMemo } from 'react';
import debounce from 'lodash.debounce';
import { db } from '../Firebase/config';
import { collection, getDocs, onSnapshot } from 'firebase/firestore';
import * as XLSX from 'xlsx';
import useAutoTranslate from '../hooks/useAutoTranslate';

// Icons
import { 
  FiFilter, 
  FiDownload, 
  FiX, 
  FiUsers, 
  FiEye,
  FiSearch,
  FiHome,
  FiLoader,
  FiChevronLeft,
  FiChevronRight,
  FiSliders,
  FiBarChart2,
  FiUserCheck,
  FiMapPin
} from 'react-icons/fi';
import TranslatedText from './TranslatedText';

// Components
import VoterList from './VoterList';

// Context
import { useVoterContext } from '../context/VoterContext';

const Dashboard = () => {
  const { currentLanguage, translateText, translateMultiple } = useAutoTranslate();
  const { voters: contextVoters, loading: contextLoading } = useVoterContext();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    boothNumbers: [],
    pollingStationAddress: ''
  });
  const [boothsList, setBoothsList] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportPassword, setExportPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isSticky, setIsSticky] = useState(false);

  // Memoized filtered voters
  const filteredVoters = useMemo(() => {
    if (!Array.isArray(contextVoters)) return [];

    let filtered = contextVoters;

    // Search filter
    if (searchTerm.trim()) {
      const terms = searchTerm.toLowerCase().split(/\s+/).filter(Boolean);
      filtered = filtered.filter(voter => {
        const searchableText = [
          voter.name,
          voter.voterId,
          voter.boothNumber,
          voter.pollingStationAddress,
          voter.serialNumber
        ].join(' ').toLowerCase();
        
        return terms.every(term => searchableText.includes(term));
      });
    }

    // Booth filter
    if (filters.boothNumbers?.length > 0) {
      const selected = new Set(filters.boothNumbers.map(String));
      filtered = filtered.filter(voter => 
        voter.boothNumber && selected.has(String(voter.boothNumber))
      );
    }

    // Polling station filter
    if (filters.pollingStationAddress) {
      const searchTerm = filters.pollingStationAddress.toLowerCase();
      filtered = filtered.filter(voter =>
        voter.pollingStationAddress?.toLowerCase().includes(searchTerm)
      );
    }

    return filtered;
  }, [contextVoters, searchTerm, filters]);

  // Build booths list from context voters
  useEffect(() => {
    const boothsMap = new Map();
    
    contextVoters.forEach(voter => {
      const boothNum = voter.boothNumber ? String(voter.boothNumber) : null;
      if (!boothNum) return;
      
      if (!boothsMap.has(boothNum)) {
        boothsMap.set(boothNum, { 
          number: boothNum, 
          name: voter.pollingStationAddress || `Booth ${boothNum}`, 
          count: 1 
        });
      } else {
        boothsMap.get(boothNum).count++;
      }
    });

    const boothsList = Array.from(boothsMap.values())
      .sort((a, b) => a.number.localeCompare(b.number));
    
    setBoothsList(boothsList);
  }, [contextVoters]);

  // Sticky header effect
  useEffect(() => {
    const handleScroll = () => {
      setIsSticky(window.scrollY > 100);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Debounced search
  const debouncedSearch = useCallback(
    debounce(() => {
      // Search is handled in the memoized filteredVoters
    }, 300),
    []
  );

  useEffect(() => {
    debouncedSearch();
    return () => debouncedSearch.cancel();
  }, [searchTerm, debouncedSearch]);

  // Filter handlers
  const handleFilterChange = useCallback((filterType, value) => {
    setFilters(prev => ({ ...prev, [filterType]: value }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({ boothNumbers: [], pollingStationAddress: '' });
    setSearchTerm('');
  }, []);

  // Export handlers
  const handleExport = useCallback(() => {
    setShowExportModal(true);
  }, []);

  const verifyPasswordAndExport = useCallback(async () => {
    if ((exportPassword || '').trim() === 'admin8668722207') {
      await exportAllVoters();
      setShowExportModal(false);
      setExportPassword('');
      setPasswordError('');
    } else {
      setPasswordError('Invalid password. Please try again.');
    }
  }, [exportPassword]);

  const exportAllVoters = async () => {
    try {
      const exportData = contextVoters.map(voter => ({
        'Serial Number': voter.serialNumber || '',
        'Voter ID': voter.voterId || '',
        'Name': voter.name || '',
        'Age': voter.age || '',
        'Gender': voter.gender || '',
        'Booth Number': voter.boothNumber || '',
        'Polling Station': voter.pollingStationAddress || '',
        'Address': voter.survey?.address || voter.address || '',
        'House Number': voter.houseNumber || '',
        'Phone': voter.survey?.mobile || voter.phone || '',
        'Has Voted': voter.hasVoted ? 'Yes' : 'No',
        'Family Members': voter.familyMembers ? 'Yes' : 'No',
        'Support Status': voter.supportStatus || '',
        'Assigned Karyakarta': voter.assignedKaryakarta || ''
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Voters Data');

      const date = new Date().toISOString().split('T')[0];
      const filename = `Voters_Data_${date}.xlsx`;
      XLSX.writeFile(wb, filename);

      alert(`Successfully exported ${exportData.length} voter records to ${filename}`);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export data. Please try again.');
    }
  };

  // Stats calculation
  const stats = useMemo(() => ({
    total: contextVoters.length,
    filtered: filteredVoters.length,
    filteredOut: contextVoters.length - filteredVoters.length
  }), [contextVoters.length, filteredVoters.length]);

  const StatsCard = ({ icon: Icon, label, value, color, subtitle }) => (
    <div className="group bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 hover:border-orange-200">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${color === 'text-orange-600' ? 'bg-orange-50' : color === 'text-blue-600' ? 'bg-blue-50' : 'bg-green-50'} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className={`text-lg ${color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-gray-500 truncate">
            <TranslatedText>{label}</TranslatedText>
          </p>
          <p className={`text-xl font-bold ${color} truncate`}>{value.toLocaleString()}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-0.5"><TranslatedText>{subtitle}</TranslatedText></p>}
        </div>
      </div>
    </div>
  );

  if (contextLoading && filteredVoters.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="relative">
            <div className="w-16 h-16 border-3 border-gray-200 rounded-full animate-spin"></div>
            <div className="w-16 h-16 border-3 border-transparent border-t-orange-500 rounded-full absolute top-0 left-0 animate-spin"></div>
            <FiLoader className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-orange-500 text-lg animate-pulse" />
          </div>
          <div className="text-gray-600 text-sm font-medium mt-4">
            <TranslatedText>Loading voter data...</TranslatedText>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sticky Search & Controls Bar */}
      <div className={`bg-white border-b border-gray-200 transition-all duration-300 z-40 ${
        isSticky ? 'fixed top-0 left-0 right-0 shadow-md' : 'relative'
      }`}>
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch">
            {/* Search Input */}
            <div className="flex-1 relative">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
              <input
                type="text"
                placeholder="Search by name, voter ID, booth..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all duration-200 bg-white text-sm placeholder-gray-400"
              />
            </div>

            <div className="flex gap-2">
              {/* Filter Toggle */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`px-4 py-2.5 rounded-xl border transition-all duration-200 flex items-center gap-2 text-sm font-medium ${
                  showFilters 
                    ? 'bg-orange-50 border-orange-200 text-orange-700' 
                    : 'bg-white border-gray-300 text-gray-700 hover:border-orange-300'
                }`}
              >
                <FiSliders className="text-lg" />
                <span className="hidden sm:inline"><TranslatedText>Filters</TranslatedText></span>
              </button>

              {/* Export Button */}
              <button
                onClick={handleExport}
                className="px-4 py-2.5 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-all duration-200 flex items-center gap-2 text-sm font-medium shadow-sm hover:shadow-md"
              >
                <FiDownload className="text-lg" />
                <span className="hidden sm:inline"><TranslatedText>Export</TranslatedText></span>
              </button>
            </div>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Booth Filter */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-800 mb-2">
                    <TranslatedText>Booths</TranslatedText>
                  </h4>
                  <div className="max-h-48 overflow-auto">
                    {boothsList.map(booth => (
                      <label key={booth.number} className="flex items-center gap-2 mb-2 text-sm">
                        <input
                          type="checkbox"
                          className="form-checkbox h-4 w-4 text-orange-600"
                          checked={filters.boothNumbers.includes(booth.number)}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setFilters(prev => {
                              const boothNumbers = checked 
                                ? [...prev.boothNumbers, booth.number]
                                : prev.boothNumbers.filter(b => b !== booth.number);
                              return { ...prev, boothNumbers };
                            });
                          }}
                        />
                        <span className="text-gray-700">Booth {booth.number}</span>
                        <span className="text-xs text-gray-500">({booth.count})</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Polling Station Filter */}
                <div>
                  <h4 className="text-sm font-semibold text-gray-800 mb-2">
                    <TranslatedText>Polling Station</TranslatedText>
                  </h4>
                  <input
                    type="text"
                    placeholder="Filter by polling station..."
                    value={filters.pollingStationAddress}
                    onChange={(e) => handleFilterChange('pollingStationAddress', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>
              
              <div className="flex justify-between items-center mt-4">
                <button
                  onClick={clearFilters}
                  className="text-sm text-gray-600 hover:text-gray-800"
                >
                  <TranslatedText>Clear all filters</TranslatedText>
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowFilters(false)}
                    className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    <TranslatedText>Close</TranslatedText>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className={`max-w-7xl mx-auto px-4 ${isSticky ? 'pt-28' : 'pt-6'} pb-6`}>
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <StatsCard
            icon={FiUsers}
            label="Total Voters"
            value={stats.total}
            color="text-blue-600"
          />
          <StatsCard
            icon={FiUserCheck}
            label="Filtered Voters"
            value={stats.filtered}
            color="text-orange-600"
            subtitle={`${stats.filteredOut} filtered out`}
          />
          <StatsCard
            icon={FiMapPin}
            label="Booths"
            value={boothsList.length}
            color="text-green-600"
          />
        </div>

        {/* Voter List */}
        <VoterList voters={filteredVoters} loading={contextLoading} />
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-3">
              <TranslatedText>Export Data</TranslatedText>
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              <TranslatedText>Enter password to export voter data</TranslatedText>
            </p>
            <input
              type="password"
              value={exportPassword}
              onChange={(e) => setExportPassword(e.target.value)}
              placeholder="Enter password..."
              className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all duration-200 mb-3 text-sm"
            />
            {passwordError && (
              <p className="text-red-500 text-sm mb-3">{passwordError}</p>
            )}
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setShowExportModal(false);
                  setExportPassword('');
                  setPasswordError('');
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors text-sm"
              >
                <TranslatedText>Cancel</TranslatedText>
              </button>
              <button
                onClick={verifyPasswordAndExport}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all duration-200 text-sm font-medium"
              >
                <TranslatedText>Export</TranslatedText>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;