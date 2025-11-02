import React, { memo, useCallback } from 'react';
import { FiEye, FiMapPin } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import TranslatedText from './TranslatedText';

const VoterList = memo(({ voters = [], loading = false }) => {
  const navigate = useNavigate();

  // Handle navigation with useCallback for better performance
  const handleViewDetails = useCallback((voterId, e) => {
    if (e) {
      e.stopPropagation();
    }
    navigate(`/voter/${voterId}`);
  }, [navigate]);

  // Handle card click
  const handleCardClick = useCallback((voterId) => {
    navigate(`/voter/${voterId}`);
  }, [navigate]);

  // Early return with "No Results" message
  if (!loading && (!Array.isArray(voters) || voters.length === 0)) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <div className="max-w-md mx-auto">
          <div className="text-5xl mb-4">🔍</div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">
            <TranslatedText>No Voters Found</TranslatedText>
          </h3>
          <p className="text-gray-600">
            <TranslatedText>
              Try adjusting your search terms or filters to find what you're looking for.
            </TranslatedText>
          </p>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading && voters.length === 0) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="bg-white shadow-sm border border-gray-100 rounded-lg p-4 animate-pulse"
          >
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="flex items-center gap-3 mt-1">
                      <div className="h-6 bg-gray-200 rounded w-20"></div>
                      <div className="h-4 bg-gray-200 rounded w-24"></div>
                    </div>
                  </div>
                  <div className="w-8 h-8 bg-gray-200 rounded-lg"></div>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 bg-gray-200 rounded mt-0.5"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {voters.map((voter, index) => (
        <div
          key={voter.id || index}
          onClick={() => handleCardClick(voter.id)}
          className="bg-white shadow-sm border border-gray-100 rounded-lg p-4 hover:shadow-md hover:border-orange-200 cursor-pointer transition-all duration-200"
        >
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 text-base truncate">
                    <TranslatedText>{voter.name || 'N/A'}</TranslatedText>
                  </h3>
                  <div className="flex items-center gap-3 mt-1">
                    <span className=" text-orange-600 text-xs font-medium">
                      <TranslatedText>{voter.boothNumber || 'N/A'}</TranslatedText>
                    </span>
                    <span className="text-orange-600 text-xs">
                      <TranslatedText>ID - </TranslatedText> {voter.voterId || 'N/A'}
                    </span>
                    {voter.serialNumber && (
                      <span className="text-orange-600 text-xs">
                        <TranslatedText>Serial Number - </TranslatedText> {voter.serialNumber}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={(e) => handleViewDetails(voter.id, e)}
                  className="p-2 text-gray-800 hover:bg-orange-50 rounded-lg transition-colors duration-200"
                  title="View Details"
                >
                  <FiEye className="w-4 h-4" />
                </button>
              </div>

              {voter.pollingStationAddress && (
                <div className="flex items-start gap-2">
                  {/* <FiMapPin className="text-orange-500 mt-0.5 flex-shrink-0" /> */}
                  <p className="text-sm text-gray-800 leading-tight">
                    <TranslatedText>{voter.pollingStationAddress}</TranslatedText>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
});

VoterList.displayName = 'VoterList';

export default VoterList;