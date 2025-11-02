/**
 * Consent Dialog Component
 * Explicit user approval before automation actions
 * Based on Comet Browser research: User-Agency & Consent Gating
 */

import React, { useState } from 'react';
import { CheckCircle, XCircle, Info, AlertCircle } from 'lucide-react';

export interface ConsentRequest {
  id: string;
  action: string;
  supplier: string;
  details: {
    description: string;
    riskLevel: 'low' | 'medium' | 'high';
    dataAccess?: string[];
    affectedSystems?: string[];
  };
  timestamp: Date;
}

interface ConsentDialogProps {
  request: ConsentRequest | null;
  onApprove: (requestId: string, notes?: string) => void;
  onDeny: (requestId: string, reason?: string) => void;
}

export const ConsentDialog: React.FC<ConsentDialogProps> = ({
  request,
  onApprove,
  onDeny
}) => {
  const [notes, setNotes] = useState('');
  const [denyReason, setDenyReason] = useState('');
  const [showDenyForm, setShowDenyForm] = useState(false);

  if (!request) return null;

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-green-500 bg-green-500/10 border-green-500';
      case 'medium': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500';
      case 'high': return 'text-red-500 bg-red-500/10 border-red-500';
      default: return 'text-gray-500 bg-gray-500/10 border-gray-500';
    }
  };

  const getRiskIcon = (level: string) => {
    switch (level) {
      case 'low': return <Info className="w-5 h-5" />;
      case 'medium': return <AlertCircle className="w-5 h-5" />;
      case 'high': return <AlertCircle className="w-5 h-5" />;
      default: return <Info className="w-5 h-5" />;
    }
  };

  const handleApprove = () => {
    onApprove(request.id, notes || undefined);
    setNotes('');
  };

  const handleDeny = () => {
    if (showDenyForm) {
      onDeny(request.id, denyReason || undefined);
      setDenyReason('');
      setShowDenyForm(false);
    } else {
      setShowDenyForm(true);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-lg max-w-2xl w-full shadow-2xl animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-white mb-2">
                Action Approval Required
              </h2>
              <p className="text-gray-400">
                The assistant requests permission to perform the following action
              </p>
            </div>
            <div className={`px-3 py-1 rounded-full border text-sm font-medium ${getRiskColor(request.details.riskLevel)}`}>
              <span className="flex items-center gap-1">
                {getRiskIcon(request.details.riskLevel)}
                {request.details.riskLevel.toUpperCase()} RISK
              </span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Action Details */}
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Supplier:</span>
                <span className="text-white font-medium ml-2">{request.supplier}</span>
              </div>
              <div>
                <span className="text-gray-500">Action:</span>
                <span className="text-white font-medium ml-2">{request.action}</span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-sm font-semibold text-gray-400 mb-2">What will happen:</h3>
            <p className="text-white bg-gray-800/50 rounded p-3">
              {request.details.description}
            </p>
          </div>

          {/* Data Access */}
          {request.details.dataAccess && request.details.dataAccess.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-400 mb-2">Data accessed:</h3>
              <div className="flex flex-wrap gap-2">
                {request.details.dataAccess.map((data, idx) => (
                  <span key={idx} className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded border border-blue-500/30">
                    {data}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Affected Systems */}
          {request.details.affectedSystems && request.details.affectedSystems.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-400 mb-2">Affected systems:</h3>
              <div className="flex flex-wrap gap-2">
                {request.details.affectedSystems.map((system, idx) => (
                  <span key={idx} className="px-2 py-1 bg-purple-500/20 text-purple-400 text-xs rounded border border-purple-500/30">
                    {system}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Optional Notes */}
          {!showDenyForm && (
            <div>
              <label className="block text-sm font-semibold text-gray-400 mb-2">
                Approval notes (optional):
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm resize-none focus:outline-none focus:border-blue-500"
                rows={2}
                placeholder="Add any notes about this approval..."
              />
            </div>
          )}

          {/* Deny Reason */}
          {showDenyForm && (
            <div>
              <label className="block text-sm font-semibold text-red-400 mb-2">
                Reason for denial (required):
              </label>
              <textarea
                value={denyReason}
                onChange={(e) => setDenyReason(e.target.value)}
                className="w-full bg-gray-800 border border-red-500 rounded px-3 py-2 text-white text-sm resize-none focus:outline-none focus:border-red-400"
                rows={2}
                placeholder="Why are you denying this action?"
                autoFocus
              />
            </div>
          )}
        </div>

        {/* Footer - Action Buttons */}
        <div className="p-6 border-t border-gray-700 flex gap-3">
          <button
            onClick={handleApprove}
            disabled={showDenyForm}
            className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
              showDenyForm
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-green-500/50'
            }`}
          >
            <CheckCircle className="w-5 h-5" />
            Approve Action
          </button>
          
          <button
            onClick={handleDeny}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium transition-all shadow-lg hover:shadow-red-500/50 flex items-center justify-center gap-2"
          >
            <XCircle className="w-5 h-5" />
            {showDenyForm ? 'Confirm Denial' : 'Deny Action'}
          </button>

          {showDenyForm && (
            <button
              onClick={() => setShowDenyForm(false)}
              className="px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>
          )}
        </div>

        {/* Privacy Notice */}
        <div className="px-6 pb-4">
          <p className="text-xs text-gray-500 text-center">
            All approvals and denials are logged for compliance. This action will be recorded in your audit trail.
          </p>
        </div>
      </div>
    </div>
  );
};
