class AppError extends Error {
  /**
   * Operational application error with HTTP status code and optional metadata.
   *
   * @param {string} message
   * @param {number} [statusCode=500]
   * @param {object} [options]
   * @param {string} [options.code]
   * @param {unknown} [options.details]
   */
  constructor(message, statusCode = 500, options = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';
    this.code = options.code ?? null;
    this.details = options.details ?? null;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
