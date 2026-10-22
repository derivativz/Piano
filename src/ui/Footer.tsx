import React from 'react';
import { BRAND } from '../config';

interface FooterProps {
  onOpenSettings?: () => void;
}

/**
 * Editorial Master Footer.
 * Houses brand metadata, quick status readouts, and the required attribution credit.
 */
export const Footer: React.FC<FooterProps> = ({ onOpenSettings }) => {
  return (
    <div className="ivory-editorial-footer">
      <div className="footer-meta">
        <span className="footer-brand">{BRAND}</span>
        <span className="footer-spec">61-KEY CONCERT GRAND · C2 (36) TO C7 (96)</span>
      </div>

      <div className="footer-attribution">
        <span>Piano samples: <strong>Salamander Grand Piano</strong> by Alexander Holm, CC BY 3.0.</span>
      </div>

      <div className="footer-controls">
        {onOpenSettings && (
          <button type="button" className="footer-link-btn" onClick={onOpenSettings}>
            AUDIO & KEY SETTINGS
          </button>
        )}
      </div>
    </div>
  );
};