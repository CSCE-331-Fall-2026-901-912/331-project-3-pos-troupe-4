import React, { useState, useEffect, useRef } from 'react';
import { getOrderStatus, updateOrderStatus } from '../../api';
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
  smsConsent = true,
  currentStatus = 'In Queue',
  onStatusChange,
  isMobile = false
}) {
  const [notifications, setNotifications] = useState([]);
  const [activeBanner, setActiveBanner] = useState(null);
  const [isThreadOpen, setIsThreadOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const prevCountRef = useRef(0);
  const bannerTimerRef = useRef(null);

  // Poll for order status & SMS notifications
  useEffect(() => {
    if (!orderId) return;

    let isMounted = true;

    async function pollStatus() {
      try {
        const data = await getOrderStatus(orderId);
        if (!isMounted || !data) return;

        const notifs = data.notifications || [];
        setNotifications(notifs);

        if (data.order?.order_status && onStatusChange) {
          onStatusChange(data.order.order_status);
        }

        // Trigger push banner if new notification arrived
        if (notifs.length > prevCountRef.current) {
          const newest = notifs[notifs.length - 1];
          setActiveBanner(newest);
          playChimeSound();

          if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
          bannerTimerRef.current = setTimeout(() => {
            if (isMounted) setActiveBanner(null);
          }, 6500);
        }
        prevCountRef.current = notifs.length;
      } catch (err) {
        console.warn('Status poll check:', err.message);
      }
    }

    pollStatus();
    const interval = setInterval(pollStatus, 3500);

    return () => {
      isMounted = false;
      clearInterval(interval);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [orderId, onStatusChange]);

  // Handle fast-forward demo status button
  async function handleAdvanceDemo(newStatus) {
    if (!orderId || isUpdatingStatus) return;
    setIsUpdatingStatus(true);
    try {
      const res = await updateOrderStatus(orderId, newStatus);
      if (res?.notification) {
        setNotifications((prev) => [...prev, res.notification]);
        setActiveBanner(res.notification);
        playChimeSound();
        if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = setTimeout(() => setActiveBanner(null), 6500);
      }
      if (onStatusChange) {
        onStatusChange(newStatus);
      }
    } catch (err) {
      console.error('Demo advance failed:', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  const normalizedStatus = (currentStatus || 'In Queue').toLowerCase();

  return (
    <>
      {/* iOS-Style Push Notification Banner */}
      {activeBanner && (
        <aside
          className="sms-push-banner"
          onClick={() => {
            setIsThreadOpen(true);
            setActiveBanner(null);
          }}
          role="alert"
          aria-live="assertive"
          aria-label="SMS Notification from Troupe 04 Boba"
        >
          <div className="sms-banner-header">
            <div className="sms-banner-sender-group">
              <span className="sms-banner-app-icon">💬</span>
              <span className="sms-banner-app-name">MESSAGES · Troupe 04 Boba</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="sms-banner-time">now</span>
              <button
                type="button"
                className="sms-banner-close-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveBanner(null);
                }}
                aria-label="Dismiss banner"
              >
                ✕
              </button>
            </div>
          </div>
          <p className="sms-banner-body">{activeBanner.message}</p>
          <span className="sms-banner-hint">Tap to view SMS conversation thread →</span>
        </aside>
      )}

      {/* Barista Simulation Quick Controller & SMS Thread Action Bar */}
      <div className="order-notification-actions-row" style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            className="sms-thread-trigger-btn"
            onClick={() => setIsThreadOpen(true)}
            aria-label={`View SMS thread, ${notifications.length} updates`}
          >
            <span>💬 SMS Updates</span>
            <span className="sms-badge">{notifications.length}</span>
          </button>

          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
            📱 {customerPhone ? `Sent to ${customerPhone}` : 'SMS notifications active'}
          </span>
        </div>

        {/* Live Presentation Demo Helper Bar */}
        <section className="barista-demo-controller" aria-label="Demo Barista Controller">
          <div className="barista-demo-header">
            <span className="barista-demo-title">
              ⚡ Barista Fast-Forward Controller
            </span>
            <span className="barista-demo-badge">Presentation Sandbox</span>
          </div>
          <p style={{ margin: '0 0 4px', fontSize: '0.78rem', color: '#475569' }}>
            Simulate kitchen staff actions to trigger real-time SMS banners &amp; status progression:
          </p>
          <div className="barista-demo-buttons">
            <button
              type="button"
              className={`demo-status-btn ${normalizedStatus === 'in queue' ? 'active' : ''}`}
              onClick={() => handleAdvanceDemo('In Queue')}
              disabled={isUpdatingStatus}
            >
              ⏳ In Queue
            </button>
            <button
              type="button"
              className={`demo-status-btn ${normalizedStatus === 'preparing' || normalizedStatus === 'in progress' ? 'active' : ''}`}
              onClick={() => handleAdvanceDemo('Preparing')}
              disabled={isUpdatingStatus}
            >
              🧋 Brewing
            </button>
            <button
              type="button"
              className={`demo-status-btn ${normalizedStatus === 'ready' || normalizedStatus === 'completed' ? 'active' : ''}`}
              onClick={() => handleAdvanceDemo('Ready')}
              disabled={isUpdatingStatus}
            >
              🎉 Ready!
            </button>
          </div>
        </section>
      </div>

      {/* Simulated SMS Conversation Drawer / Modal */}
      {isThreadOpen && (
        <div className="sms-thread-backdrop" onClick={() => setIsThreadOpen(false)}>
          <div
            className="sms-thread-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="SMS Conversation"
          >
            <div className="sms-modal-header">
              <div className="sms-modal-contact">
                <div className="sms-contact-avatar">🧋</div>
                <div className="sms-contact-info">
                  <h3>Troupe 04 Boba</h3>
                  <span>{customerPhone || 'Customer Mobile'} · Verified Business</span>
                </div>
              </div>
              <button
                type="button"
                className="sms-modal-close-btn"
                onClick={() => setIsThreadOpen(false)}
                aria-label="Close message thread"
              >
                ✕
              </button>
            </div>

            <div className="sms-messages-container">
              <div className="sms-timestamp-divider">
                Today · Order #{orderId}
              </div>

              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#64748b', padding: '24px 0', fontSize: '0.88rem' }}>
                  Connecting to carrier sandbox...
                </div>
              ) : (
                notifications.map((msg, index) => (
                  <div key={msg.id || index} className="sms-bubble incoming">
                    <div>{msg.message}</div>
                    <div className="sms-bubble-meta">
                      <span className="sms-bubble-status-tag">{msg.status || 'Status update'}</span>
                      <span>{msg.sent_at ? new Date(msg.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="sms-modal-footer">
              <span>✓ Delivered via Troupe 04 Boba SMS Gateway</span>
              <button
                type="button"
                style={{ background: 'transparent', border: 'none', color: '#2e6f5e', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                onClick={() => setIsThreadOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
