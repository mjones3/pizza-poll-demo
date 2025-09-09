import { VoteState, AppError, ErrorHandlingConfig } from '@/types/pizza-poll'

// Default error handling configuration
const DEFAULT_CONFIG: ErrorHandlingConfig = {
  maxRetries: 3,
  retryDelay: 1000,
  enableLogging: process.env.NODE_ENV === 'development',
  fallbackValues: {
    voteState: {
      yesVotes: 0,
      noVotes: 0,
      totalVotes: 0,
      yesPercentage: 0,
      noPercentage: 0,
    },
  },
}

// Error logging utility
export const logError = (error: AppError | Error, context?: string): void => {
  if (!DEFAULT_CONFIG.enableLogging) return

  const timestamp = new Date().toISOString()
  const errorInfo =
    error instanceof Error
      ? {
          type: 'unknown' as const,
          message: error.message,
          timestamp: new Date(),
          recoverable: false,
        }
      : error

  console.error(`[${timestamp}] ${context ? `${context}: ` : ''}`, {
    type: errorInfo.type,
    message: errorInfo.message,
    recoverable: errorInfo.recoverable,
    stack: error instanceof Error ? error.stack : undefined,
  })
}

// Create standardized error objects
export const createAppError = (
  type: AppError['type'],
  message: string,
  recoverable = true
): AppError => ({
  type,
  message,
  timestamp: new Date(),
  recoverable,
})

// Data validation utilities with comprehensive error handling
export const validateVoteState = (data: any): VoteState | null => {
  try {
    if (!data || typeof data !== 'object') {
      logError(createAppError('validation', 'Vote state data is not an object'))
      return null
    }

    const requiredFields = [
      'yesVotes',
      'noVotes',
      'totalVotes',
      'yesPercentage',
      'noPercentage',
    ]
    const missingFields = requiredFields.filter(
      field => typeof data[field] !== 'number' || isNaN(data[field])
    )

    if (missingFields.length > 0) {
      logError(
        createAppError(
          'validation',
          `Missing or invalid fields: ${missingFields.join(', ')}`
        )
      )
      return null
    }

    // Validate ranges
    if (data.yesVotes < 0 || data.noVotes < 0 || data.totalVotes < 0) {
      logError(createAppError('validation', 'Vote counts cannot be negative'))
      return null
    }

    if (
      data.yesPercentage < 0 ||
      data.yesPercentage > 100 ||
      data.noPercentage < 0 ||
      data.noPercentage > 100
    ) {
      logError(
        createAppError('validation', 'Percentages must be between 0 and 100')
      )
      return null
    }

    // Validate totals consistency
    const calculatedTotal = data.yesVotes + data.noVotes
    if (Math.abs(calculatedTotal - data.totalVotes) > 0.01) {
      logError(
        createAppError('validation', 'Vote totals are inconsistent'),
        'validateVoteState'
      )

      // Auto-correct the total
      data.totalVotes = calculatedTotal
    }

    // Recalculate percentages for accuracy
    if (data.totalVotes > 0) {
      data.yesPercentage = Math.round((data.yesVotes / data.totalVotes) * 100)
      data.noPercentage = Math.round((data.noVotes / data.totalVotes) * 100)

      // Ensure percentages add up to 100%
      if (data.yesPercentage + data.noPercentage !== 100) {
        if (data.yesVotes >= data.noVotes) {
          data.yesPercentage = 100 - data.noPercentage
        } else {
          data.noPercentage = 100 - data.yesPercentage
        }
      }
    } else {
      data.yesPercentage = 0
      data.noPercentage = 0
    }

    return data as VoteState
  } catch (error) {
    logError(
      error instanceof Error
        ? error
        : createAppError('validation', 'Unknown validation error')
    )
    return null
  }
}

// Validate vote options
export const validateVoteOption = (option: any): option is 'yes' | 'no' => {
  const isValid = option === 'yes' || option === 'no'
  if (!isValid) {
    logError(createAppError('validation', `Invalid vote option: ${option}`))
  }
  return isValid
}

// Sanitize numeric values
export const sanitizeNumber = (
  value: any,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  defaultValue = 0
): number => {
  try {
    if (typeof value !== 'number' || isNaN(value)) {
      return defaultValue
    }
    return Math.max(min, Math.min(max, Math.floor(value)))
  } catch (error) {
    logError(
      error instanceof Error
        ? error
        : createAppError('validation', 'Number sanitization error')
    )
    return defaultValue
  }
}

// Sanitize percentage values
export const sanitizePercentage = (value: any, defaultValue = 0): number => {
  return sanitizeNumber(value, 0, 100, defaultValue)
}

// Safe JSON parsing with error handling
export const safeJsonParse = <T>(jsonString: string, fallback: T): T => {
  try {
    const parsed = JSON.parse(jsonString)
    return parsed as T
  } catch (error) {
    logError(createAppError('validation', 'JSON parsing failed'))
    return fallback
  }
}

// Retry mechanism for network operations
export const withRetry = async <T>(
  operation: () => Promise<T>,
  maxRetries = DEFAULT_CONFIG.maxRetries,
  delay = DEFAULT_CONFIG.retryDelay
): Promise<T> => {
  let lastError: Error | null = null

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error')

      if (attempt === maxRetries) {
        logError(
          createAppError(
            'network',
            `Operation failed after ${maxRetries} attempts: ${lastError.message}`
          )
        )
        throw lastError
      }

      logError(
        createAppError(
          'network',
          `Attempt ${attempt} failed, retrying in ${delay}ms: ${lastError.message}`
        )
      )
      await new Promise(resolve => setTimeout(resolve, delay))
      delay *= 1.5 // Exponential backoff
    }
  }

  throw lastError || new Error('Operation failed')
}

// Error boundary helper for React components
export const createErrorBoundaryWrapper = <T extends Record<string, any>>(
  Component: any, // Using any to avoid React import issues in utility file
  fallbackComponent?: any
) => {
  return (props: T) => {
    try {
      // This would be used in React components that import React
      // The actual JSX would be handled by the consuming component
      return { Component, props, error: null }
    } catch (error) {
      logError(
        error instanceof Error
          ? error
          : createAppError('unknown', 'Component render error')
      )
      return { Component: fallbackComponent, props: { error }, error }
    }
  }
}

// Network status utilities
export const isOnline = (): boolean => {
  try {
    return navigator.onLine
  } catch (error) {
    logError(createAppError('network', 'Unable to check online status'))
    return true // Assume online if we can't check
  }
}

// Safe localStorage operations
export const safeLocalStorage = {
  getItem: (key: string, fallback: string | null = null): string | null => {
    try {
      return localStorage.getItem(key) || fallback
    } catch (error) {
      logError(createAppError('unknown', 'localStorage getItem failed'))
      return fallback
    }
  },

  setItem: (key: string, value: string): boolean => {
    try {
      localStorage.setItem(key, value)
      return true
    } catch (error) {
      logError(createAppError('unknown', 'localStorage setItem failed'))
      return false
    }
  },

  removeItem: (key: string): boolean => {
    try {
      localStorage.removeItem(key)
      return true
    } catch (error) {
      logError(createAppError('unknown', 'localStorage removeItem failed'))
      return false
    }
  },
}

// Debounce utility for preventing rapid successive calls
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null

  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout)
    }

    timeout = setTimeout(() => {
      try {
        func(...args)
      } catch (error) {
        logError(
          error instanceof Error
            ? error
            : createAppError('unknown', 'Debounced function error')
        )
      }
    }, wait)
  }
}

// Throttle utility for limiting function calls
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle = false

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      try {
        func(...args)
      } catch (error) {
        logError(
          error instanceof Error
            ? error
            : createAppError('unknown', 'Throttled function error')
        )
      }

      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

// Export default configuration for external use
export { DEFAULT_CONFIG }
