/**
 * User Agency Controls Component
 * Implements Comet Browser user-agency patterns:
 * - Kill Switch (emergency stop)
 * - Pause/Resume controls
 * - Transparency indicators
 * Based on research: User-Agency Headed Browser Automation
 */

import React, { useState, useEffect } from 'react';
import { AlertTriangle, Pause, Play, Shield, Activity } from 'lucide-react';

interface UserAgencyControlsProps {
  sessionId: string | null;
  onKillSwitch: () => void;
  onPause: () => void;
  onResume: () => void;
  automationActive: boolean;
  isPaused: boolean;
}

export const UserAgencyControls: React.FC<UserAgencyControlsProps> = ({
  sessionId,
  onKillSwitch,
  onPause,
  onResume,
  automationActive,
  isPaused
}) => {
  const [showKillConfirm, setShowKillConfirm] = useState(false);
  const [actionsCount, setActionsCount] = useState(0);

  useEffect(() => {
    // Reset on new session
    if (sessionId) {
      setActionsCount(0);
    }
  }, [sessionId]);

  const handleKillSwitch = () => {
    setShowKillConfirm(true);
  };

  const confirmKillSwitch = () => {
    onKillSwitch();
    setShowKillConfirm(false);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {/* Status Indicator */}
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-xl">
        <div className="flex items-center gap-2 text-sm">
          <div className="flex items-center gap-1.5">
            <Activity className={`w-4 h-4 ${automationActive ? 'text-green-500 animate-pulse' : 'text-gray-500'}`} />
            <span className="text-gray-300">
              {automationActive ? (isPaused ? 'Paused' : 'Active') : 'Idle'}
            </span>
          </div>
          {automationActive && (
            <div className="flex items-center gap-1.5 border-l border-gray-700 pl-2 ml-2">
              <Shield className="w-4 h-4 text-blue-500" />
              <span className="text-gray-400 text-xs">{actionsCount} actions</span>
            </div>
          )}
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex gap-2">
        {/* Pause/Resume Button */}
        {automationActive && (
          <button
            onClick={isPaused ? onResume : onPause}
            className={`px-4 py-3 rounded-lg font-medium transition-all shadow-lg ${
              isPaused
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-yellow-600 hover:bg-yellow-700 text-white'
            }`}
            title={isPaused ? 'Resume automation' : 'Pause automation'}
          >
            {isPaused ? (
              <>
                <Play className="w-5 h-5 inline mr-2" />
                Resume
              </>
            ) : (
              <>
                <Pause className="w-5 h-5 inline mr-2" />
                Pause
              </>
            )}
          </button>
        )}

        {/* Kill Switch Button */}
        <button
          onClick={handleKillSwitch}
          disabled={!automationActive}
          className={`px-6 py-3 rounded-lg font-bold transition-all shadow-lg ${
            automationActive
              ? 'bg-red-600 hover:bg-red-700 text-white hover:shadow-red-500/50'
              : 'bg-gray-600 text-gray-400 cursor-not-allowed'
          }`}
          title="Emergency stop - halt all automation immediately"
        >
          <AlertTriangle className="w-5 h-5 inline mr-2" />
          STOP ALL
        </button>
      </div>

      {/* Kill Switch Confirmation Modal */}
      {showKillConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-red-500 rounded-lg p-6 max-w-md shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-8 h-8 text-red-500" />
              <h3 className="text-xl font-bold text-white">Stop All Automation?</h3>
            </div>
            
            <p className="text-gray-300 mb-6">
              This will immediately halt all active automation across all suppliers.
              Any in-progress actions will be stopped and logged for audit.
            </p>

            <div className="flex gap-3">
              <button
                onClick={confirmKillSwitch}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded font-medium transition-colors"
              >
                Yes, Stop Everything
              </button>
              <button
                onClick={() => setShowKillConfirm(false)}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded font-medium transition-colors"
              >
                Cancel
              </button>
            </div>

            <p className="text-gray-500 text-xs mt-4 text-center">
              All actions are logged for compliance and audit purposes
            </p>
          </div>
        </div>
      )}

      {/* Transparency Notice */}
      {automationActive && (
        <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-2 text-xs text-blue-300">
          <Shield className="w-3 h-3 inline mr-1" />
          User agency controls active
        </div>
      )}
    </div>
  );
};
