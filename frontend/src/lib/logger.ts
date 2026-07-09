/**
 * Global Application Logger
 * Provides structured, levelled logging for API routes and server-side actions.
 */

type LogLevel = "INFO" | "WARN" | "ERROR" | "SECURITY";

interface LogEntry {
  level: LogLevel;
  message: string;
  context?: Record<string, unknown>;
  timestamp: string;
}

function formatLog(entry: LogEntry): string {
  const prefix = `[${entry.timestamp}] [${entry.level}]`;
  const context = entry.context ? ` | ${JSON.stringify(entry.context)}` : "";
  return `${prefix} ${entry.message}${context}`;
}

function log(level: LogLevel, message: string, context?: Record<string, unknown>) {
  const entry: LogEntry = {
    level,
    message,
    context,
    timestamp: new Date().toISOString(),
  };

  const formatted = formatLog(entry);

  switch (level) {
    case "ERROR":
    case "SECURITY":
      console.error(formatted);
      break;
    case "WARN":
      console.warn(formatted);
      break;
    default:
      console.log(formatted);
  }
}

export const logger = {
  info: (message: string, context?: Record<string, unknown>) =>
    log("INFO", message, context),
  warn: (message: string, context?: Record<string, unknown>) =>
    log("WARN", message, context),
  error: (message: string, context?: Record<string, unknown>) =>
    log("ERROR", message, context),
  security: (message: string, context?: Record<string, unknown>) =>
    log("SECURITY", message, context),
};
