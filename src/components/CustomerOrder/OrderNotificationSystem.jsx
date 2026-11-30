import React, { useState, useEffect, useRef } from 'react';
import { getOrderStatus } from '../../api';
import './OrderNotificationSystem.css';

// Synthesizes a subtle, pleasant iOS-style chime via Web Audio API
function playChimeSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12); // A5

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.12); // A5
    osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.28); // D6

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.55);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.55);
  } catch (err) {
    // Audio context may be restricted by autoplay policy; silent fallback is intentional
  }
}

export default function OrderNotificationSystem({
  orderId,
  customerPhone,
  customerEmail,
  smsConsent = true,
  emailConsent = true,
  currentStatus = 'In Queue',
  onStatusChange,
  isMobile = false,
  isSimulated = false
}) {
  const [activeToast, setActiveToast] = useState(null);
  const prevStatusRef = useRef(currentStatus);
  const toastTimerRef = useRef(null);

  // Poll for live order status from server
  useEffect(() => {
    if (!orderId) return;

    let isMounted = true;

    async function pollStatus() {
      try {
        const data = await getOrderStatus(orderId);
        if (!isMounted || !data) return;

        const serverStatus = data.order?.order_status;
        if (serverStatus && serverStatus !== prevStatusRef.current) {
          prevStatusRef.current = serverStatus;
          if (onStatusChange) {
            onStatusChange(serverStatus);
          }

          // Trigger pleasant audio chime and status banner
          playChimeSound();
          setActiveToast(`Order #${orderId} status: ${serverStatus}`);

          if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
          toastTimerRef.current = setTimeout(() => {
            if (isMounted) setActiveToast(null);
          }, 5000);
        }
      } catch (err) {
        console.warn('Status poll check:', err.message);
      }
    }

    pollStatus();
    const interval = setInterval(pollStatus, 3000);

    return () => {
      isMounted = false;
      clearInterval(interval);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [orderId, onStatusChange]);

  const hasPhone = Boolean(customerPhone && smsConsent);
  const hasEmail = Boolean(customerEmail && emailConsent);

  return (
    <div className="order-notification-system-root">
      {/* Status Update Toast Banner */}
      {activeToast && (
        <aside
          className={`order-status-toast ${isMobile ? 'is-mobile-toast' : ''}`}
          role="status"
          aria-live="polite"
        >
          <div className="order-toast-content">
            <span className="order-toast-icon">🧋</span>
            <div className="order-toast-body">
              <strong>Order Status Updated</strong>
              <span>{activeToast}</span>
            </div>
            <button
              type="button"
              className="order-toast-dismiss"
              onClick={() => setActiveToast(null)}
              aria-label="Dismiss status notification"
            >
              ✕
            </button>
          </div>
        </aside>
      )}

      {/* Live Notification Indicator Card (SMS & Email) */}
      <div className="order-email-indicator-card">
        <span className="order-email-icon">{hasPhone && hasEmail ? '📲' : hasPhone ? '📱' : '✉️'}</span>
        <div className="order-email-text-wrap">
          <strong className="order-email-title">Live Updates & Receipt Dispatched</strong>
          <span className="order-email-desc">
            {hasPhone && hasEmail
              ? `📱 SMS texts sent to ${customerPhone} · ✉️ Email updates to ${customerEmail}`
              : hasPhone
              ? `📱 Real-time SMS text updates sent to ${customerPhone}`
              : hasEmail
              ? `✉️ Real-time brewing and pickup updates sent to ${customerEmail}`
              : 'Order confirmed! Status will update live above as drinks are prepared.'}
          </span>
        </div>
      </div>
    </div>
  );
}
