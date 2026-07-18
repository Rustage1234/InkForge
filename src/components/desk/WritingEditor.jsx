import db from '@/api/base44Client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Save, Download, Clock, Target, Zap, Square,
  AlertTriangle, Focus, AlignCenter, Keyboard, ChevronRight,
  Image, History, Sidebar, X, PauseCircle, ShieldAlert, Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useSanctum } from '@/lib/SanctumContext';
import { useFocusLock } from '@/hooks/useFocusLock';
import WritingToolbar from './WritingToolbar';
import AIPanel from './AIPanel';
import ChapterOutline from './ChapterOutline';
import VersionHistory from './VersionHistory';
import FindReplacePanel from './FindReplacePanel';
import { saveLocal, loadLocal, saveVersion, clearLocal } from '@/lib/autosave';
import { saveLocalVersion, syncBundleToDb } from '@/lib/localVersions';
import { useAuth } from '@/lib/AuthContext';

import AIInactivityAssist from './AIInactivityAssist';
import ResearchPause from './ResearchPause';
import { EDITOR_THEMES } from '@/lib/editorThemes';
import ConsistencyAnalyzer from './ConsistencyAnalyzer';
import LoreAwarePanel from './LoreAwarePanel';

const IDLE_PROMPTS = [
  "The cursor blinks. So do you. Keep going.",
  "Your character is waiting. What happens next?",
  "Don't edit. Just write. Fix it later.",
  "One more sentence. That's all.",
  "The story only moves if you move it.",
  "What does your character want right now?",
  "Write the next thing that happens. Go.",
];

const GENTLE_IDLE_PROMPTS = [
  "Nice pace today.",
  "The words are finding their rhythm.",
  "Every sentence is a step forward.",
  "You're here, and that's enough.",
  "The story will wait for you.",
  "Quiet progress is still progress.",
];

export default function WritingEditor({ config, onEnd, forcePaused = false }) {
  const { user } = useAuth();
  const { profile, updateProfile, recalculateTotalWords, tabSwitchCount, setTabSwitchCount, setLockdownActive, applyFocusPenalty, focusMode, setFocusMode, setLiveSessionStats, extraTime, setExtraTime, midSessionExtraSeconds, setMidSessionExtraSeconds } = useSanctum();

  // Apply time boosts from active_boosts at session start
  const timeBoostSeconds = (profile?.active_boosts || []).reduce((total, b) => {
    if (b.item_id === 'time_boost') return total + 5 * 60;
    if (b.item_id === 'time_boost_10') return total + 10 * 60;
    if (b.item_id === 'time_boost_30') return total + 30 * 60;
    if (b.item_id === 'time_boost_60') return total + 60 * 60;
    return total;
  }, 0);
  // extraTime is stored as seconds (set by handleAddTime when user extends session)
  const bonusSeconds = extraTime || 0;
  const [secondsLeft, setSecondsLeft] = useState(config.duration * 60 + timeBoostSeconds + bonusSeconds);

  // Clear extraTime after consuming it so it doesn't compound on next fresh session
  useEffect(() => {
    if (bonusSeconds > 0) setExtraTime(0);
  }, []);

  // Mid-session time boost: add seconds to timer immediately when boost used during session
  useEffect(() => {
    if (!midSessionExtraSeconds || midSessionExtraSeconds <= 0) return;
    setSecondsLeft(prev => prev + midSessionExtraSeconds);
    setMidSessionExtraSeconds(0);
  }, [midSessionExtraSeconds]);
  const [isPaused, setIsPaused] = useState(false);
  const [startTime] = useState(Date.now());
  const [totalActiveSeconds, setTotalActiveSeconds] = useState(0);
  const [penaltyFlash, setPenaltyFlash] = useState(null);
  const [penaltyAmount, setPenaltyAmount] = useState(0);
  const [typewriterMode, setTypewriterMode] = useState(false);
  const [showToolbar, setShowToolbar] = useState(true);
  const [dropCap, setDropCap] = useState(false);
  const [idlePrompt, setIdlePrompt] = useState(null);
  const [lastTyped, setLastTyped] = useState(Date.now());
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [initialWordCount, setInitialWordCount] = useState(0);
  const [showOutline, setShowOutline] = useState(true);
  const [showVersions, setShowVersions] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [showAnalyzer, setShowAnalyzer] = useState(false);
  const [showLoreRadar, setShowLoreRadar] = useState(false);
  const [crashRecovery, setCrashRecovery] = useState(null);
  const [editorTheme, setEditorTheme] = useState('default');
  const [researchPauseActive, setResearchPauseActive] = useState(false);
  const researchPauseRef = useRef(false);
  const imageUploadActiveRef = useRef(false);
  const firstTypedAtRef = useRef(null);
  const [firstTypedAt, setFirstTypedAt] = useState(null);

  // Analytics state
  const [focusBreaks, setFocusBreaks] = useState([]);
  const [wpmHistory, setWpmHistory] = useState([]);
  const wpmSnapshotRef = useRef(null);
  const activeSecondsRef = useRef(0);

  const intervalRef = useRef(null);
  const idleTimerRef = useRef(null);
  const autosaveRef = useRef(null);
  const versionRef = useRef(null);
  const handleEndSessionRef = useRef(null);
  const editorRef = useRef(null);
  const imageInputRef = useRef(null);
  const isPausedRef = useRef(false);
  const breakLogRef = useRef([]);
  const currentBreakRef = useRef(null);
  const nudgeShownRef = useRef(false);

  const activeBoosts = profile?.active_boosts || [];
  const hasShield = activeBoosts.some(b =>
    b.item_id === 'focus_shield' || b.item_id === 'focus_shield_pro' || b.item_id === 'obsidian_shield' || b.item_id === 'sanctuary_mode'
  );
  const hasCalmScroll = activeBoosts.some(b => b.item_id === 'calm_scroll');
  const hasAIAssist = (profile?.inventory || []).some(i => i.item_id === 'ai_assist' && i.quantity > 0) ||
    activeBoosts.some(b => b.item_id === 'ai_assist');

  // Fetch collaborator emails for the current project so saved drafts are visible to all collaborators
  const [draftCollaboratorEmails, setDraftCollaboratorEmails] = useState([]);
  useEffect(() => {
    if (!config.projectId) { setDraftCollaboratorEmails([]); return; }
    db.entities.Project.filter({ id: config.projectId }).then(results => {
      if (results[0]) {
        const proj = results[0];
        const emails = [...new Set([...(proj.collaborator_emails || []), proj.created_by].filter(Boolean))];
        setDraftCollaboratorEmails(emails);
      }
    }).catch(() => {});
  }, [config.projectId]);

  // Sync pause ref — also respond to forcePaused from parent (route change)
  useEffect(() => {
    if (forcePaused && !isPausedRef.current) {
      setIsPaused(true);
      isPausedRef.current = true;
    } else if (!forcePaused && isPausedRef.current) {
      // Only resume if we were paused due to route — don't override tab-visibility pause
      if (!document.hidden) {
        setIsPaused(false);
        isPausedRef.current = false;
      }
    }
  }, [forcePaused]);

  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);

  // Pause timer when the browser tab is hidden (user switches to another tab/window)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsPaused(true);
        isPausedRef.current = true;
      } else {
        setIsPaused(false);
        isPausedRef.current = false;
        setTimeout(() => editorRef.current?.focus(), 100);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // On mount: prefer autosave (covers "add time" remount), then fall back to config.initialContent
  useEffect(() => {
    const saved = loadLocal(config.projectId);
    const html = saved?.html || config.initialContent || null;
    if (html) {
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.innerHTML = html;
          updateCounts();
          // Capture baseline so WPM + wordsWritten only count NEW words this session
          const text = editorRef.current.innerText || '';
          const baseWords = text.trim() ? text.trim().split(/\s+/).length : 0;
          setInitialWordCount(baseWords);
        }
      }, 50);
    }
  }, []);

  // Keep the combined skip ref in sync
  const updateSkipRef = useCallback(() => {
    skipFullscreenRef.current = researchPauseRef.current || imageUploadActiveRef.current;
  }, []);

  const handleResearchPauseStart = useCallback(() => {
    researchPauseRef.current = true;
    updateSkipRef();
    setResearchPauseActive(true);
    setIsPaused(true);
    isPausedRef.current = true;
    // Exit fullscreen so user can freely browse
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleResearchPauseEnd = useCallback(() => {
    researchPauseRef.current = false;
    updateSkipRef();
    setResearchPauseActive(false);
    setIsPaused(false);
    isPausedRef.current = false;
    // Re-enter fullscreen now that the research break is over
    requestFullscreenRef.current?.();
    setTimeout(() => editorRef.current?.focus(), 100);
  }, []);

  const handleResearchDeductCoins = useCallback(async (amount) => {
    if (!profile) return;
    const newCurrency = Math.max(0, (profile.currency || 0) - amount);
    await updateProfile({ currency: newCurrency });
  }, [profile, updateProfile]);

  const handleFocusPenalty = useCallback(async (reason) => {
    if (focusMode) return;
    if (researchPauseRef.current) return; // no penalty during research break
    setTabSwitchCount(prev => prev + 1);
    setLockdownActive(true);
    setPenaltyFlash(reason);
    const lost = hasCalmScroll ? Math.floor((await applyFocusPenalty()) * 0.5) : await applyFocusPenalty();
    setPenaltyAmount(lost);
    setTimeout(() => setPenaltyFlash(null), 3500);
    setTimeout(() => setLockdownActive(false), 4000);
  }, [setTabSwitchCount, setLockdownActive, focusMode, applyFocusPenalty, hasCalmScroll]);

  const handleFocusBreak = useCallback(({ type, startedAt }) => {
    if (researchPauseRef.current) return; // research break handles its own pause
    setIsPaused(true);
    currentBreakRef.current = { type, startedAt, duration: 0 };
  }, []);

  const handleFocusReturn = useCallback(({ duration }) => {
    if (researchPauseRef.current) return; // research break handles its own resume
    setIsPaused(false);
    if (currentBreakRef.current) {
      const b = { ...currentBreakRef.current, duration };
      breakLogRef.current = [...breakLogRef.current, b];
      setFocusBreaks([...breakLogRef.current]);
      currentBreakRef.current = null;
    }
    // Restore focus to editor
    setTimeout(() => editorRef.current?.focus(), 100);
  }, []);

  const skipFullscreenRef = useRef(false);
  // skipFullscreenRef is true whenever we want to suppress the exit-fullscreen → end-session logic
  // (research pause OR image upload file dialog)
  const requestFullscreenRef = useRef(null);

  const { requestFullscreen, isFocused } = useFocusLock({
    active: true,
    onPenalty: handleFocusPenalty,
    hasShield,
    onFocusBreak: handleFocusBreak,
    onFocusReturn: handleFocusReturn,
    onExitConfirmed: () => { if (!skipFullscreenRef.current) handleEndSessionRef.current?.(false, true); },
    skipFullscreenRestore: skipFullscreenRef,
  });
  // Keep ref in sync so callbacks defined before useFocusLock can still call requestFullscreen
  useEffect(() => { requestFullscreenRef.current = requestFullscreen; }, [requestFullscreen]);

  const updateCounts = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const text = el.innerText || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    setWordCount(words);
    setCharCount(text.length);
  }, []);

  const getText = useCallback(() => editorRef.current?.innerText || '', []);
  const getHTML = useCallback(() => editorRef.current?.innerHTML || '', []);

  const goalPercent = Math.min((wordCount / config.wordGoal) * 100, 100);
  // WPM only counts NEW words written this session (excludes loaded content)
  const newWordsWritten = Math.max(0, wordCount - initialWordCount);
  const wpmElapsedMinutes = firstTypedAt ? (Date.now() - firstTypedAt) / 60000 : 0;
  const wpm = wpmElapsedMinutes > 0 ? Math.round(newWordsWritten / wpmElapsedMinutes) : 0;

  const totalPages = Math.max(1, Math.ceil(wordCount / 250));

  // Idle detection — behavior varies by accountability level
  useEffect(() => {
    const accountability = config.accountability || 'standard';
    const isGentle = accountability === 'gentle';
    const idleThreshold = isGentle ? 60000 : 30000;

    const checkIdle = () => {
      const idleTime = Date.now() - lastTyped;
      if (idleTime > idleThreshold) {
        if (isGentle) {
          // Gentle: one nudge per session max, motivational copy
          if (!nudgeShownRef.current) {
            nudgeShownRef.current = true;
            setIdlePrompt(GENTLE_IDLE_PROMPTS[Math.floor(Math.random() * GENTLE_IDLE_PROMPTS.length)]);
          }
        } else {
          setIdlePrompt(IDLE_PROMPTS[Math.floor(Math.random() * IDLE_PROMPTS.length)]);
        }
      } else {
        if (!isGentle) setIdlePrompt(null);
      }
    };
    idleTimerRef.current = setInterval(checkIdle, 5000);
    return () => clearInterval(idleTimerRef.current);
  }, [lastTyped, config.accountability]);

  // Main timer — pauses when unfocused
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      if (isPausedRef.current) return;
      activeSecondsRef.current += 1;
      setTotalActiveSeconds(s => s + 1);
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          handleEndSessionRef.current(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  // Push live session stats into context every 5s so Challenges page can track progress
  useEffect(() => {
    const pushStats = () => {
      const text = editorRef.current?.innerText || '';
      const totalWc = text.trim() ? text.trim().split(/\s+/).length : 0;
      const newWords = Math.max(0, totalWc - (initialWordCount || 0));
      const elapsedMinutes = Math.max(1, Math.round((Date.now() - startTime) / 60000));
      // WPM uses only new words typed this session
      const typingStart = firstTypedAtRef.current;
      const typingMinutes = typingStart ? Math.max(0.1, (Date.now() - typingStart) / 60000) : null;
      const currentWpm = typingMinutes ? Math.round(newWords / typingMinutes) : 0;
      const focused = tabSwitchCount === 0;
      setLiveSessionStats({
        words: newWords,
        minutes: elapsedMinutes,
        wpm: currentWpm,
        focused,
        active: true,
      });
    };
    const t = setInterval(pushStats, 5000);
    pushStats();
    return () => {
      clearInterval(t);
      setLiveSessionStats(null);
    };
  }, [startTime, tabSwitchCount, setLiveSessionStats]);

  // WPM snapshot every 30s for analytics chart
  useEffect(() => {
    wpmSnapshotRef.current = setInterval(() => {
      if (isPausedRef.current) return;
      const text = getText();
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      const elapsed = (Date.now() - startTime) / 60000;
      const currentWpm = elapsed > 0.1 ? Math.round(words / elapsed) : 0;
      const label = `${Math.floor(elapsed)}m`;
      setWpmHistory(prev => [...prev, { wpm: currentWpm, label }]);
    }, 30000);
    return () => clearInterval(wpmSnapshotRef.current);
  }, []);

  // Autosave every 30s
  useEffect(() => {
    autosaveRef.current = setInterval(() => {
      const html = getHTML();
      const text = getText();
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      saveLocal(config.projectId, html, words);
    }, 30000);
    return () => clearInterval(autosaveRef.current);
  }, []);

  // Version snapshot every 5 minutes (localStorage rolling history)
  useEffect(() => {
    versionRef.current = setInterval(() => {
      const html = getHTML();
      const text = getText();
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      if (words > 10) saveVersion(config.projectId, html, words);
    }, 300000);
    return () => clearInterval(versionRef.current);
  }, []);

  // DB sync is handled globally by AppLayout (every 10 min, regardless of session state)

  // Draft autosave: debounced — saves 2-3s after each edit stops
  const draftSaveTimerRef = useRef(null);
  const lastDraftSaveRef = useRef(0);
  const scheduleDraftSave = useCallback(() => {
    clearTimeout(draftSaveTimerRef.current);
    draftSaveTimerRef.current = setTimeout(() => {
      const html = getHTML();
      const text = getText();
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      if (words > 0) {
        // Save to localStorage rolling history
        saveVersion(config.projectId, html, words, 'Auto-save');
        // Save to IndexedDB local version history (non-blocking)
        saveLocalVersion(config.projectId, html, words, user?.email || '', 'Auto-save').catch(() => {});
        const now = Date.now();
        if (now - lastDraftSaveRef.current > 2 * 60 * 1000) {
          handleSaveDraft(true);
          lastDraftSaveRef.current = now;
        }
      }
    }, 2500);
  }, [getHTML, getText, config.projectId, user?.email]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const handleEndSession = useCallback((timerExpired = false, bypassMinWords = false) => {
    clearInterval(intervalRef.current);
    // Clear any pending debounced draft save and save immediately
    clearTimeout(draftSaveTimerRef.current);
    const html = getHTML();
    const text = getText();
    const totalWords = text.trim() ? text.trim().split(/\s+/).length : 0;
    // Only count words written THIS session (subtract pre-loaded content)
    const words = Math.max(0, totalWords - (initialWordCount || 0));

    // Enforce 100-word minimum — if timer hasn't expired, user hasn't written enough, and didn't ESC out
    if (!timerExpired && !bypassMinWords && words < 100) {
      // Re-start the timer from where it left off
      intervalRef.current = setInterval(() => {
        if (isPausedRef.current) return;
        setSecondsLeft(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            handleEndSessionRef.current(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      // Show a toast-style warning via a temporary state flag
      setPenaltyFlash('min_words');
      setTimeout(() => setPenaltyFlash(null), 3000);
      return;
    }

    // Force immediate draft save before session end
    if (totalWords > 0) {
      db.entities.Draft.create({
        title: `Session end ${new Date().toLocaleString()}`,
        content: html,
        project_id: config.projectId || '',
        word_count: totalWords,
        collaborator_emails: draftCollaboratorEmails,
      }).catch(() => {});
    }

    saveVersion(config.projectId, html, totalWords, 'Session end');
    if (config.projectId && totalWords > 0) {
      // Update project with actual current word count from editor content (total, not session-only)
      db.entities.Project.update(config.projectId, { current_words: totalWords, content: html });
    }
    // Only clear autosave after content is captured — pass projectId (never empty)
    const pid = config.projectId || '';
    saveLocal(pid, html, totalWords); // ensure latest content is in autosave for Add Time flow
    // Don't call clearLocal here — AppLayout/handleAddTime relies on this for "Add Time"
    // clearLocal will be called by the new session start if user doesn't add time

    const totalMinutes = Math.max(1, Math.round((Date.now() - startTime) / 60000));
    // WPM based on new words only and actual typing time
    const typingMinutes = firstTypedAtRef.current ? Math.max(0.1, (Date.now() - firstTypedAtRef.current) / 60000) : totalMinutes;
    const finalWpm = words > 0 ? Math.round(words / typingMinutes) : 0;
    const totalElapsedSecs = Math.round((Date.now() - startTime) / 1000);

    onEnd({
      text,
      html,
      wordsWritten: words, // only NEW words this session
      durationMinutes: totalMinutes,
      wpm: finalWpm,
      goalMet: words >= config.wordGoal,
      wordGoal: config.wordGoal,
      sessionDurationGoal: config.duration,
      projectId: config.projectId,
      timerExpired,
      focusBreaks: breakLogRef.current,
      wpmHistory,
      totalSeconds: totalElapsedSecs,
      activeSeconds: activeSecondsRef.current,
      accountability: config.accountability,
    });
  }, [getText, getHTML, config, startTime, wpmHistory, onEnd, initialWordCount]);

  // Keep ref in sync so the timer always calls the latest version
  useEffect(() => { handleEndSessionRef.current = handleEndSession; }, [handleEndSession]);

  const handleSaveDraft = async (auto = false) => {
    const html = getHTML();
    const text = getText();
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    await db.entities.Draft.create({
      title: auto ? `Auto-save ${new Date().toLocaleString()}` : `Draft — ${new Date().toLocaleString()}`,
      content: html,
      project_id: config.projectId || '',
      word_count: words,
      collaborator_emails: draftCollaboratorEmails,
    });
  };

  const handleManualSave = useCallback(async () => {
    const html = getHTML();
    const text = getText();
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    saveLocal(config.projectId, html, words);
    saveVersion(config.projectId, html, words, `Manual ${new Date().toLocaleTimeString()}`);
    await handleSaveDraft(false);
    if (config.projectId) {
      await db.entities.Project.update(config.projectId, { current_words: words, content: html });
    }
    // Update total_words in profile so FlowState reflects this save
    recalculateTotalWords().catch(() => {});
    toast.success('Saved successfully', { duration: 2000 });
  }, [getHTML, getText, config.projectId, recalculateTotalWords]);

  const handleExport = () => {
    const html = getHTML();
    const doc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Export</title><style>
      body { font-family: Georgia, serif; font-size: 16px; line-height: 1.7; max-width: 740px; margin: 40px auto; color: #111; }
      @media print { body { margin: 0; } }
      div[style*="page-break-after"] { page-break-after: always; break-after: page; }
    </style></head><body>${html}</body></html>`;
    const blob = new Blob([doc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sanctum-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleInsertAI = (text) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    // Move caret to end so the AI result always appends rather than replacing selected text
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    document.execCommand('insertText', false, '\n\n' + text);
    updateCounts();
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      imageUploadActiveRef.current = false;
      updateSkipRef();
      requestFullscreen();
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      const el = editorRef.current;
      if (!el) return;
      imageUploadActiveRef.current = false;
      updateSkipRef();
      el.focus();
      document.execCommand('insertHTML', false, `<img src="${dataUrl}" alt="Inserted image" style="max-width:100%;border-radius:8px;margin:8px 0;" />`);
      updateCounts();
      requestFullscreen();
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRestoreVersion = (html, wordCount) => {
    const el = editorRef.current;
    if (!el) return;
    // Save current state as a checkpoint before restoring
    const currentHtml = getHTML();
    const currentText = getText();
    const currentWords = currentText.trim() ? currentText.trim().split(/\s+/).length : 0;
    if (currentWords > 0) {
      saveLocalVersion(config.projectId, currentHtml, currentWords, user?.email || '', 'Pre-restore checkpoint').catch(() => {});
    }
    el.innerHTML = html;
    updateCounts();
  };

  const handleRestoreCrash = () => {
    if (!crashRecovery || !editorRef.current) return;
    editorRef.current.innerHTML = crashRecovery.html;
    updateCounts();
    setCrashRecovery(null);
  };

  const handleKeyDown = useCallback((e) => {
    const mod = e.ctrlKey || e.metaKey;
    const shift = e.shiftKey;

    // Enter: if caret is inside a HEADING span (font-size >= 20px), break out to body style
    if (e.key === 'Enter' && !mod && !shift) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        let node = sel.getRangeAt(0).startContainer;
        let headingSpan = null;
        while (node && node !== e.currentTarget) {
          if (node.nodeType === 1) {
            const fs = parseFloat(node.style?.fontSize || '0');
            // Only intercept for actual heading sizes (>= 20px), not body text
            if (fs >= 20) {
              headingSpan = node;
              break;
            }
          }
          node = node.parentNode;
        }
        if (headingSpan) {
          e.preventDefault();
          const newRange = document.createRange();
          newRange.setStartAfter(headingSpan);
          newRange.collapse(true);
          sel.removeAllRanges();
          sel.addRange(newRange);
          document.execCommand('insertHTML', false, '<br><span style="font-size:16px;font-weight:normal;">\u200B</span>');
          const allResetSpans = editorRef.current?.querySelectorAll('span[style*="font-size:16px;font-weight:normal"]');
          if (allResetSpans && allResetSpans.length > 0) {
            const last = allResetSpans[allResetSpans.length - 1];
            const r2 = document.createRange();
            r2.setStart(last.firstChild || last, last.firstChild ? 1 : 0);
            r2.collapse(true);
            sel.removeAllRanges();
            sel.addRange(r2);
          }
          return;
        }
      }
    }

    // Save: Ctrl+S
    if (mod && !shift && e.key === 's') {
      e.preventDefault();
      handleManualSave();
      return;
    }

    // Paste without formatting: Ctrl+Shift+V
    if (mod && shift && e.key === 'v') {
      e.preventDefault();
      navigator.clipboard.readText().then(text => {
        document.execCommand('insertText', false, text);
        updateCounts();
      });
      return;
    }

    // Alignment
    if (mod && !shift && e.key === 'l') { e.preventDefault(); document.execCommand('justifyLeft', false); return; }
    if (mod && !shift && e.key === 'j') { e.preventDefault(); document.execCommand('justifyFull', false); return; }

    // Find & Replace: Ctrl+H
    if (mod && !shift && e.key === 'h') {
      e.preventDefault();
      setShowFindReplace(f => !f);
      return;
    }

    // Font size: Ctrl+Shift+> / Ctrl+Shift+<
    if (mod && shift && (e.key === '>' || e.key === '.')) {
      e.preventDefault();
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        const span = document.createElement('span');
        const current = parseFloat(window.getComputedStyle(range.startContainer.parentElement).fontSize) || 16;
        span.style.fontSize = (current + 2) + 'px';
        range.surroundContents(span);
      }
      return;
    }
    if (mod && shift && (e.key === '<' || e.key === ',')) {
      e.preventDefault();
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        const span = document.createElement('span');
        const current = parseFloat(window.getComputedStyle(range.startContainer.parentElement).fontSize) || 16;
        span.style.fontSize = Math.max(8, current - 2) + 'px';
        range.surroundContents(span);
      }
      return;
    }

    // Hyperlink: Ctrl+K
    if (mod && !shift && e.key === 'k') {
      e.preventDefault();
      const url = window.prompt('Enter URL:');
      if (url) document.execCommand('createLink', false, url);
      return;
    }

    // Tab: indent / Shift+Tab: dedent
    if (e.key === 'Tab') {
      e.preventDefault();
      if (shift) {
        document.execCommand('outdent', false);
      } else {
        document.execCommand('insertText', false, '\t');
      }
      return;
    }
  }, [handleManualSave, updateCounts, setShowFindReplace]);

  const timerColor = secondsLeft < 120 ? 'text-sanctum-red' : secondsLeft < 300 ? 'text-sanctum-gold' : 'text-foreground';
  const activeTheme = EDITOR_THEMES.find(t => t.id === editorTheme) || EDITOR_THEMES[0];
  const penaltyMessages = {
    tab_switch: { title: 'Tab Switch Detected!', sub: 'You left the browser. XP penalty applied.' },
    window_blur: { title: 'Window Unfocused!', sub: 'Keep your eyes on your words. Penalty applied.' },
    min_words: { title: 'Minimum Not Reached!', sub: 'Write at least 100 new words before ending your session.' },
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col relative">

      {/* Pause overlay when focus is lost — hidden during research break (ResearchPause shows its own banner) */}
      <AnimatePresence>
        {isPaused && !researchPauseActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4"
          >
            <PauseCircle className="w-16 h-16 text-sanctum-gold animate-pulse" />
            <p className="text-xl font-bold text-sanctum-gold">Session Paused</p>
            <p className="text-sm text-muted-foreground">Return to this window to resume writing</p>
            <p className="text-xs text-muted-foreground">Timer is paused — your progress is safe</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Crash recovery banner */}
      <AnimatePresence>
        {crashRecovery && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="bg-sanctum-gold/10 border-b border-sanctum-gold/30 px-4 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-sanctum-gold">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Unsaved session found ({crashRecovery.wordCount} words — {new Date(crashRecovery.savedAt).toLocaleString()})</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" className="h-6 text-xs bg-sanctum-gold/20 text-sanctum-gold hover:bg-sanctum-gold/30 border-0 px-2" onClick={handleRestoreCrash}>Restore</Button>
              <button onClick={() => setCrashRecovery(null)} className="text-muted-foreground hover:text-foreground"><X className="w-3.5 h-3.5" /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Penalty Flash */}
      <AnimatePresence>
        {penaltyFlash && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 bg-sanctum-red/10 border-2 border-sanctum-red/40 pointer-events-none flex items-start justify-center pt-20">
            <div className="bg-card border border-sanctum-red/40 rounded-xl px-6 py-4 flex items-center gap-4 shadow-xl pointer-events-auto">
              <AlertTriangle className="w-6 h-6 text-sanctum-red flex-shrink-0" />
              <div>
                <p className="font-bold text-sanctum-red">{penaltyMessages[penaltyFlash]?.title}</p>
                <p className="text-xs text-muted-foreground">{penaltyMessages[penaltyFlash]?.sub}</p>
                {penaltyAmount > 0 && <p className="text-xs text-sanctum-gold font-mono mt-1">-{penaltyAmount} ¤ (25% of balance)</p>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Bar */}
      <AnimatePresence>
        {!focusMode && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-border bg-card/50 backdrop-blur-sm text-xs">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sanctum-blue" />
              <span className={`font-mono font-bold ${timerColor}`}>{formatTime(secondsLeft)}</span>
              {isPaused && <span className="text-sanctum-gold text-xs font-semibold">PAUSED</span>}
            </div>
            <div className="flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-sanctum-green" />
              <span className="font-mono text-muted-foreground">
                <span className={wordCount >= config.wordGoal ? 'text-sanctum-green font-bold' : 'text-foreground'}>{wordCount}</span>
                <span> / {config.wordGoal}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-sanctum-gold" />
              <span className="font-mono text-muted-foreground">{wpm} WPM</span>
            </div>
            <span className="text-muted-foreground hidden sm:inline">{totalPages}pg</span>
            {focusBreaks.length > 0 && (
              <span className="text-xs text-sanctum-red font-mono">{focusBreaks.length} break{focusBreaks.length !== 1 ? 's' : ''}</span>
            )}
            <div className="flex-1 max-w-[140px]">
              <Progress value={goalPercent} className="h-1.5 bg-muted [&>div]:bg-sanctum-green [&>div]:transition-all" />
            </div>

            <div className="flex items-center gap-1 ml-auto">
              <ResearchPause
                onPause={handleResearchPauseStart}
                onResume={handleResearchPauseEnd}
                onDeductCoins={handleResearchDeductCoins}
              />
              {/* Image upload button — uses skipFullscreenRef so file dialog doesn't trigger session end */}
              <button
                title="Insert image"
                onClick={() => {
                  imageUploadActiveRef.current = true;
                  updateSkipRef();
                  imageInputRef.current?.click();
                }}
                className="p-1.5 rounded transition-colors text-muted-foreground hover:text-sanctum-blue"
              >
                <Image className="w-3.5 h-3.5" />
              </button>
              <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              <button onClick={() => setShowToolbar(t => !t)} className={`p-1.5 rounded transition-colors ${showToolbar ? 'text-sanctum-green' : 'text-muted-foreground hover:text-foreground'}`}>
                <Keyboard className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setTypewriterMode(t => !t)} className={`p-1.5 rounded transition-colors ${typewriterMode ? 'text-sanctum-purple' : 'text-muted-foreground hover:text-foreground'}`}>
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setFocusMode(t => !t)} className={`p-1.5 rounded transition-colors ${focusMode ? 'text-sanctum-gold' : 'text-muted-foreground hover:text-foreground'}`}>
                <Focus className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setShowOutline(t => !t)} className={`p-1.5 rounded transition-colors ${showOutline ? 'text-sanctum-blue' : 'text-muted-foreground hover:text-foreground'}`}>
                <Sidebar className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setShowVersions(t => !t)} className={`p-1.5 rounded transition-colors ${showVersions ? 'text-sanctum-purple' : 'text-muted-foreground hover:text-foreground'}`}>
                <History className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setShowLoreRadar(t => !t)} title="Lore Radar" className={`p-1.5 rounded transition-colors ${showLoreRadar ? 'text-sanctum-blue' : 'text-muted-foreground hover:text-sanctum-blue'}`}>
                <Users className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => setShowAnalyzer(t => !t)} title="Consistency Analyzer" className={`p-1.5 rounded transition-colors ${showAnalyzer ? 'text-sanctum-purple' : 'text-muted-foreground hover:text-sanctum-purple'}`}>
                <ShieldAlert className="w-3.5 h-3.5" />
              </button>

              <Button variant="ghost" size="sm" onClick={handleManualSave} className="text-muted-foreground hover:text-foreground h-7 w-7 p-0">
                <Save className="w-3.5 h-3.5" />
              </Button>
              <Button variant="ghost" size="sm" onClick={handleExport} className="text-muted-foreground hover:text-foreground h-7 w-7 p-0">
                <Download className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" onClick={() => handleEndSession(false)} className="bg-sanctum-red/20 text-sanctum-red hover:bg-sanctum-red/30 border border-sanctum-red/30 h-7 px-2 text-xs ml-1">
                <Square className="w-3 h-3 mr-1" /> End
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toolbar */}
      <AnimatePresence>
        {showToolbar && !focusMode && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <WritingToolbar editorRef={editorRef} dropCap={dropCap} onDropCapToggle={() => setDropCap(d => !d)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Find & Replace Panel */}
      <AnimatePresence>
        {showFindReplace && (
          <FindReplacePanel editorRef={editorRef} onClose={() => setShowFindReplace(false)} />
        )}
      </AnimatePresence>

      {/* Focus mode exit bar */}
      <AnimatePresence>
        {focusMode && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute top-3 right-4 z-10 flex items-center gap-3">
            <span className={`font-mono text-sm ${timerColor}`}>{formatTime(secondsLeft)}</span>
            {isPaused && <span className="text-sanctum-gold text-xs font-bold">PAUSED</span>}
            <span className="text-xs text-muted-foreground">{wordCount}/{config.wordGoal}</span>
            <button onClick={() => setFocusMode(false)} className="text-muted-foreground/40 hover:text-muted-foreground text-xs">Exit focus</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main: Outline | Editor | AI | Versions */}
      <div className="flex-1 flex overflow-hidden relative">
        <AnimatePresence>
          {showOutline && !focusMode && (
            <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 180, opacity: 1 }} exit={{ width: 0, opacity: 0 }}
              className="border-r border-border bg-card/50 overflow-hidden flex-shrink-0" style={{ minWidth: 0 }}>
              <ChapterOutline editorRef={editorRef} totalWords={wordCount} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Writing Area */}
        <div
          className={`flex-1 overflow-y-auto ${typewriterMode ? 'flex flex-col' : ''}`}
          style={activeTheme.style}
        >
          <div className={`${typewriterMode ? 'min-h-full flex flex-col justify-center py-[40vh]' : focusMode ? 'min-h-full flex items-start justify-center py-16' : 'min-h-full'}`}>
            {/* AI Inactivity Assist */}
            <AIInactivityAssist getText={getText} onInsert={handleInsertAI} lastTyped={lastTyped} />

            <div className={`${focusMode || typewriterMode ? 'w-full max-w-2xl mx-auto px-8' : 'w-full px-6 py-4'}`}>
              <AnimatePresence>
                {idlePrompt && !isPaused && (
                  <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="mb-4 flex items-center gap-2 text-sm text-muted-foreground/60 italic">
                    <ChevronRight className="w-3.5 h-3.5 text-sanctum-green/40" />
                    {idlePrompt}
                  </motion.div>
                )}
              </AnimatePresence>

              <div
                ref={editorRef}
                contentEditable={!isPaused && !researchPauseActive}
                suppressContentEditableWarning
                onCopy={e => e.preventDefault()}
                onCut={e => e.preventDefault()}
                onPaste={e => e.preventDefault()}
                onKeyDown={handleKeyDown}
                onInput={() => {
                  if (!firstTypedAtRef.current) {
                    firstTypedAtRef.current = Date.now();
                    setFirstTypedAt(firstTypedAtRef.current);
                  }
                  updateCounts();
                  setLastTyped(Date.now());
                  setIdlePrompt(null);

                  // Clean up orphaned zero-width span placeholders.
                  // When user types into a pending-format span (created on collapsed cursor),
                  // the \u200B is still there. Remove it so it doesn't affect word count / rendering.
                  // We do NOT restore a saved range here — we let the browser keep its own caret
                  // position to avoid the "caret jumps behind first character" issue.
                  const el = editorRef.current;
                  if (el) {
                    const sel = window.getSelection();
                    // Save caret position as node+offset (not a Range clone) so it stays valid
                    // even after text-node mutations below.
                    let caretNode = null, caretOffset = 0;
                    if (sel && sel.rangeCount > 0) {
                      const r = sel.getRangeAt(0);
                      caretNode = r.startContainer;
                      caretOffset = r.startOffset;
                    }

                    let mutated = false;
                    el.querySelectorAll('span').forEach(span => {
                      if (span.textContent === '\u200B' && span.childNodes.length === 1) {
                        // Empty placeholder — remove the whole span
                        const parent = span.parentNode;
                        if (parent) { parent.removeChild(span); mutated = true; }
                      } else if (span.textContent.length > 1 && span.textContent.includes('\u200B')) {
                        // Has real content + zero-width char — strip just the zero-width char
                        span.childNodes.forEach(node => {
                          if (node.nodeType === 3 && node.textContent.includes('\u200B')) {
                            const before = node.textContent.indexOf('\u200B');
                            node.textContent = node.textContent.replace(/\u200B/g, '');
                            // Adjust saved offset if caret is in this node and after the stripped char
                            if (caretNode === node && caretOffset > before) {
                              caretOffset = Math.max(0, caretOffset - 1);
                            }
                            mutated = true;
                          }
                        });
                      }
                    });

                    // Restore caret only when we actually mutated the DOM, using the adjusted position
                    if (mutated && caretNode && caretNode.isConnected) {
                      try {
                        const newRange = document.createRange();
                        const safeOffset = Math.min(caretOffset, caretNode.textContent?.length ?? 0);
                        newRange.setStart(caretNode, safeOffset);
                        newRange.collapse(true);
                        sel.removeAllRanges();
                        sel.addRange(newRange);
                      } catch {}
                    }
                  }

                  // Live save on every input so navigation away never loses content
                  const html = editorRef.current?.innerHTML || '';
                  const text = editorRef.current?.innerText || '';
                  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
                  saveLocal(config.projectId, html, words);
                  scheduleDraftSave();
                }}
                className={`
                  writing-area outline-none min-h-[60vh] text-foreground leading-relaxed
                  prose prose-invert prose-sm max-w-none
                  [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-3 [&_h1]:text-foreground
                  [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mb-2 [&_h2]:text-foreground
                  [&_h3]:text-lg [&_h3]:font-medium [&_h3]:mb-2 [&_h3]:text-foreground
                  [&_p]:mb-3 [&_p]:text-foreground
                  [&_blockquote]:border-l-2 [&_blockquote]:border-sanctum-purple/40 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_blockquote]:italic
                  [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3
                  [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3 [&_li]:mb-1
                  [&_strong]:text-foreground [&_strong]:font-bold [&_em]:italic
                  [&_img]:max-w-full [&_img]:rounded-lg [&_img]:my-2
                  ${focusMode ? 'text-lg' : 'text-base'}
                  ${dropCap ? 'drop-cap' : ''}
                  ${isPaused && !researchPauseActive ? 'opacity-30 pointer-events-none select-none' : ''}
                `}
                data-placeholder="Begin writing..."
                style={{ caretColor: 'hsl(142 60% 45%)', ...(activeTheme.id !== 'default' ? { color: activeTheme.style.color, fontFamily: activeTheme.style.fontFamily } : {}) }}
                spellCheck={true}
                autoCorrect="on"
                autoCapitalize="sentences"
                autoFocus
              />
            </div>
          </div>
        </div>

        {(!focusMode && hasAIAssist) && <AIPanel getText={getText} onInsert={handleInsertAI} />}

        <AnimatePresence>
          {showVersions && (
            <VersionHistory projectId={config.projectId} onRestore={handleRestoreVersion} onClose={() => setShowVersions(false)} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showLoreRadar && !focusMode && (
            <LoreAwarePanel
              projectId={config.projectId}
              getText={getText}
              onClose={() => setShowLoreRadar(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showAnalyzer && !focusMode && (
            <ConsistencyAnalyzer
              projectId={config.projectId}
              getText={getText}
              onClose={() => setShowAnalyzer(false)}
            />
          )}
        </AnimatePresence>
      </div>

      {focusMode && (
        <div className="h-0.5 bg-muted">
          <div className="h-full bg-sanctum-green transition-all duration-1000" style={{ width: `${goalPercent}%` }} />
        </div>
      )}
    </motion.div>
  );
}