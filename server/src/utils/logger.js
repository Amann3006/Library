const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
};

const SENSITIVE_KEY_PATTERN = /(password|passwd|secret|token|authorization|cookie|mongodb_uri|api[-_]?key|jwt)/i;
const URI_CREDENTIALS_PATTERN = /(mongodb(?:\+srv)?:\/\/)([^:/@\s]+):([^@\s]+)@/gi;

const isProduction = () => process.env.NODE_ENV === 'production';

const getActiveLevel = () => {
  const configured = (process.env.LOG_LEVEL || 'http').toLowerCase();
  return LOG_LEVELS[configured] ?? LOG_LEVELS.http;
};

/**
 * Masks embedded credentials inside MongoDB connection strings before logging.
 */
const redactString = (value) =>
  typeof value === 'string'
    ? value.replace(URI_CREDENTIALS_PATTERN, '$1***:***@')
    : value;

/**
 * Produces a safe copy of metadata with sensitive fields redacted.
 */
const sanitizeMeta = (meta) => {
  if (!meta || typeof meta !== 'object') return undefined;

  const clean = {};
  for (const [key, value] of Object.entries(meta)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      clean[key] = '[REDACTED]';
    } else if (typeof value === 'string') {
      clean[key] = redactString(value);
    } else if (value !== undefined) {
      clean[key] = value;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
};

/**
 * Formats a consistent, readable single-line log prefix with ISO timestamp and level.
 */
const formatLine = (level, message, meta) => {
  const timestamp = new Date().toISOString();
  const safeMessage = redactString(message);
  const safeMeta = sanitizeMeta(meta);
  const metaSuffix = safeMeta ? ` | ${JSON.stringify(safeMeta)}` : '';
  return `[${timestamp}] [${level.toUpperCase()}] ${safeMessage}${metaSuffix}`;
};

const shouldLog = (level) => LOG_LEVELS[level] <= getActiveLevel();

const logger = {
  info(message, meta) {
    if (!shouldLog('info')) return;
    console.log(formatLine('info', message, meta));
  },

  warn(message, meta) {
    if (!shouldLog('warn')) return;
    console.warn(formatLine('warn', message, meta));
  },

  http(method, url, statusCode, durationMs) {
    if (!shouldLog('http')) return;
    console.log(
      formatLine('http', `${method} ${url} -> ${statusCode} (${durationMs}ms)`)
    );
  },

  error(message, error = undefined, meta = undefined) {
    if (!shouldLog('error')) return;

    const errorMeta = { ...meta };
    if (error instanceof Error) {
      errorMeta.errorName = error.name;
      errorMeta.errorMessage = redactString(error.message);
    } else if (error !== undefined && error !== null) {
      errorMeta.errorMessage = redactString(String(error));
    }

    console.error(formatLine('error', message, errorMeta));

    // Only print full stack traces outside production to keep logs clean and safe.
    if (!isProduction() && error instanceof Error && error.stack) {
      console.error(redactString(error.stack));
    }
  },
};

export default logger;
