export class ApiError extends Error {
  constructor({ status, errorCode, message, fieldErrors = null, traceId = null, isNetworkError = false, raw = null }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
    this.fieldErrors = fieldErrors;
    this.traceId = traceId;
    this.isNetworkError = isNetworkError;
    this.raw = raw;
  }
}

const DEFAULT_STATUS_MESSAGES = Object.freeze({
  400: 'Invalid request. Please check your input.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested record was not found.',
  409: 'This action conflicts with an existing record.',
  413: 'Uploaded file exceeds the maximum allowed size.',
  415: 'This file format is not supported.',
  422: 'The requested operation cannot be completed in the current state.',
  500: 'A server error occurred. Please try again later.',
});

export function normalizeApiError(error) {
  if (error instanceof ApiError) return error;

  if (!error?.response) {
    return new ApiError({
      status: 0,
      errorCode: 'NETWORK_ERROR',
      message: error?.message === 'Network Error'
        ? 'Unable to reach the server. Please check your connection or API service.'
        : (error?.message || 'Network request failed.'),
      isNetworkError: true,
      raw: error,
    });
  }

  const { status, data } = error.response;
  const isJsonObject = data && typeof data === 'object' && !(data instanceof Blob);

  if (isJsonObject) {
    // EmpoAPI GlobalExceptionMiddleware ErrorResponse
    if (data.errorCode || data.message) {
      return new ApiError({
        status,
        errorCode: data.errorCode || `HTTP_${status}`,
        message: data.message || DEFAULT_STATUS_MESSAGES[status] || 'Request failed.',
        fieldErrors: data.errors || null,
        traceId: data.traceId || null,
        raw: error,
      });
    }

    // ASP.NET [ApiController] RFC 7807 ModelState ValidationProblemDetails
    if (data.errors && typeof data.errors === 'object') {
      const firstFieldError = Object.values(data.errors).flat().find(Boolean);
      return new ApiError({
        status,
        errorCode: 'VALIDATION_FAILED',
        message: firstFieldError || data.title || DEFAULT_STATUS_MESSAGES[400],
        fieldErrors: data.errors,
        traceId: data.traceId || null,
        raw: error,
      });
    }
  }

  return new ApiError({
    status,
    errorCode: `HTTP_${status}`,
    message: DEFAULT_STATUS_MESSAGES[status] || 'An unexpected error occurred.',
    raw: error,
  });
}
