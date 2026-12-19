import log from 'electron-log/main';
import path from 'path';

log.initialize();
log.transports.file.level = 'info';
log.transports.file.maxSize = 5 * 1024 * 1024; // 5 MB rotation
log.transports.console.level = process.env.NODE_ENV === 'development' ? 'debug' : 'warn';

export function getLogsFolder(): string {
  const file = log.transports.file.getFile();
  return path.dirname(file.path);
}

export function getLogFilePath(): string {
  return log.transports.file.getFile().path;
}

export default log;
