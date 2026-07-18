import { useEffect, useRef, useCallback, useState } from 'react';

/**
 * useFocusLock — enforces fullscreen, tracks focus breaks, pauses timer when focus lost.
 * Falls back gracefully in iframe/preview environments.
 */
export function useFocusLock({ active, onPenalty, hasShield = false, onFocusBreak, onFocusReturn, onExitConfirmed, skipFullscreenRestore }) {
  const penaltyRef = useRef(onPenalty);
  const focusBreakRef = useRef(onFocusBreak);
  const focusReturnRef = useRef(onFocusReturn);
  const onExitConfirmedRef = useRef(onExitConfirmed);
  const cooldownRef = useRef(false);
  const breakStartRef = useRef(null);
  const [isFocused, setIsFocused] = useState(true);
  const inIframe = useRef(false);
  const escPressedRef = useRef(false);
  const escTimerRef = useRef(null);

  useEffect(() => {
    penaltyRef.current = onPenalty;
    focusBreakRef.current = onFocusBreak;
    focusReturnRef.current = onFocusReturn;
    onExitConfirmedRef.current = onExitConfirmed;
  });

  // Detect if running inside an iframe (fullscreen blocked)
  useEffect(() => {
    try {
      inIframe.current = window.self !== window.top;
    } catch {
      inIframe.current = true;
    }
  }, []);

  const triggerPenalty = useCallback((reason) => {
    if (!active || hasShield || cooldownRef.current) return;
    cooldownRef.current = true;
    penaltyRef.current?.(reason);
    setTimeout(() => { cooldownRef.current = false; }, 5000);
  }, [active, hasShield]);

  const requestFullscreen = useCallback(() => {
    if (inIframe.current) return;
    const el = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    }
  }, []);

  const exitFullscreenHandler = useCallback(() => {
    if (!active || inIframe.current) return;
    if (skipFullscreenRestore?.current) return; // research pause — user intentionally exited
    const isFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (!isFullscreen) {
      // Exiting fullscreen always ends the session immediately
      onExitConfirmedRef.current?.();
    }
  }, [active, skipFullscreenRestore]);

  // Enter fullscreen when a session starts
  useEffect(() => {
    if (!active || inIframe.current) return;
    requestFullscreen();
    document.addEventListener('fullscreenchange', exitFullscreenHandler);
    document.addEventListener('webkitfullscreenchange', exitFullscreenHandler);
    return () => {
      document.removeEventListener('fullscreenchange', exitFullscreenHandler);
      document.removeEventListener('webkitfullscreenchange', exitFullscreenHandler);
    };
  }, [active, requestFullscreen, exitFullscreenHandler]);

  // Tab visibility — detect focus breaks, pause timer
  useEffect(() => {
    if (!active) return;

    const handleHidden = () => {
      if (document.hidden) {
        breakStartRef.current = Date.now();
        setIsFocused(false);
        focusBreakRef.current?.({ type: 'tab_switch', startedAt: Date.now() });
        triggerPenalty('tab_switch');
      } else {
        const duration = breakStartRef.current ? Math.round((Date.now() - breakStartRef.current) / 1000) : 0;
        breakStartRef.current = null;
        setIsFocused(true);
        focusReturnRef.current?.({ duration });
      }
    };

    document.addEventListener('visibilitychange', handleHidden);
    return () => document.removeEventListener('visibilitychange', handleHidden);
  }, [active, triggerPenalty]);

  // Window blur — secondary focus detection
  useEffect(() => {
    if (!active || inIframe.current) return;

    const handleBlur = () => {
      if (!document.hidden) {
        breakStartRef.current = breakStartRef.current || Date.now();
        setIsFocused(false);
        focusBreakRef.current?.({ type: 'window_blur', startedAt: Date.now() });
        triggerPenalty('window_blur');
      }
    };
    const handleFocus = () => {
      if (!document.hidden) {
        const duration = breakStartRef.current ? Math.round((Date.now() - breakStartRef.current) / 1000) : 0;
        breakStartRef.current = null;
        setIsFocused(true);
        focusReturnRef.current?.({ duration });
        if (!skipFullscreenRestore?.current) requestFullscreen();
      }
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [active, triggerPenalty, requestFullscreen]);

  // Block copy/paste when unfocused (outside fullscreen)
  useEffect(() => {
    if (!active) return;
    const blockCopyPaste = (e) => {
      if (!isFocused) e.preventDefault();
    };
    document.addEventListener('copy', blockCopyPaste);
    document.addEventListener('paste', blockCopyPaste);
    document.addEventListener('cut', blockCopyPaste);
    return () => {
      document.removeEventListener('copy', blockCopyPaste);
      document.removeEventListener('paste', blockCopyPaste);
      document.removeEventListener('cut', blockCopyPaste);
    };
  }, [active, isFocused]);

  return { requestFullscreen, isFocused };
}