"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";

export interface Violation {
  type: "TAB_SWITCH" | "FULLSCREEN_EXIT" | "SHORTCUT_PRESSED" | "RIGHT_CLICK";
  description: string;
}

interface UseExamLockdownProps {
  examSessionId: string;
  maxWarnings?: number;
  onTerminated?: () => void;
}

export function useExamLockdown({ examSessionId, maxWarnings = 3, onTerminated }: UseExamLockdownProps) {
  const router = useRouter();
  const [warnings, setWarnings] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLockedDown, setIsLockedDown] = useState(false);
  const violationCountRef = useRef(0);
  const socketRef = useRef<Socket | null>(null);

  // Initialize Socket.IO connection
  useEffect(() => {
    const socket = io({ path: "/api/socketio" });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join_session", { sessionId: examSessionId, role: "candidate" });
    });

    // Listen for force termination from proctor
    socket.on("exam_terminated", ({ reason }: { reason: string }) => {
      console.warn("Exam force-terminated by proctor:", reason);
      if (onTerminated) onTerminated();
      router.push(`/exam/${examSessionId}/terminated`);
    });

    return () => {
      socket.disconnect();
    };
  }, [examSessionId, onTerminated, router]);

  const reportViolation = useCallback(async (violation: Violation) => {
    violationCountRef.current += 1;
    setWarnings(violationCountRef.current);

    // Emit real-time Socket.IO event to proctor dashboard
    if (socketRef.current?.connected) {
      socketRef.current.emit("violation", {
        sessionId: examSessionId,
        type: violation.type,
        description: violation.description,
      });
    }

    try {
      const res = await fetch("/api/exam/violation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examSessionId,
          type: violation.type,
          description: violation.description,
        }),
      });
      
      const data = await res.json();
      if (data.status === "FORCE_TERMINATED" || violationCountRef.current >= maxWarnings) {
        if (onTerminated) onTerminated();
        router.push(`/exam/${examSessionId}/terminated`);
      }
    } catch (e) {
      console.error("Failed to report violation", e);
    }
  }, [examSessionId, maxWarnings, onTerminated, router]);

  const enterFullscreen = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      setIsFullscreen(true);
      setIsLockedDown(true);
    } catch (err) {
      console.error("Error attempting to enable fullscreen:", err);
    }
  };

  useEffect(() => {
    if (!isLockedDown) return;

    // Fullscreen exit tracking
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
        reportViolation({ type: "FULLSCREEN_EXIT", description: "User exited fullscreen mode." });
      } else {
        setIsFullscreen(true);
      }
    };

    // Tab/Window focus tracking
    const handleVisibilityChange = () => {
      if (document.hidden) {
        reportViolation({ type: "TAB_SWITCH", description: "Tab hidden or minimized." });
      }
    };

    const handleBlur = () => {
      reportViolation({ type: "TAB_SWITCH", description: "Window lost focus." });
    };

    const handleFocus = async () => {
      // Clipboard poisoning
      try {
        await navigator.clipboard.writeText("");
      } catch (e) {
        // Ignore clipboard write errors (e.g. permission denied)
      }
    };

    // Context Menu blocking
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      reportViolation({ type: "RIGHT_CLICK", description: "Attempted to open context menu." });
    };

    // Keyboard shortcut blocking
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const cmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

      // Block F12
      if (e.key === "F12") {
        e.preventDefault();
        reportViolation({ type: "SHORTCUT_PRESSED", description: "F12 pressed." });
      }
      
      // Block Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+T, Ctrl+N, Ctrl+P, Ctrl+S
      if (cmdOrCtrl && ["c", "v", "x", "t", "n", "p", "s"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        reportViolation({ type: "SHORTCUT_PRESSED", description: `Ctrl/Cmd + ${e.key.toUpperCase()} pressed.` });
      }

      // Block Ctrl+Shift+I (DevTools)
      if (cmdOrCtrl && e.shiftKey && e.key.toLowerCase() === "i") {
        e.preventDefault();
        reportViolation({ type: "SHORTCUT_PRESSED", description: "Ctrl+Shift+I pressed." });
      }

      // Block PrintScreen
      if (e.key === "PrintScreen") {
        e.preventDefault();
        reportViolation({ type: "SHORTCUT_PRESSED", description: "PrintScreen pressed." });
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLockedDown, reportViolation]);

  return {
    enterFullscreen,
    isLockedDown,
    isFullscreen,
    warnings,
  };
}
