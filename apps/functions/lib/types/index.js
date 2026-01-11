"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvalidPeriodError = exports.InterestAccrualError = exports.ScheduleNotFoundError = exports.InvalidTransactionError = exports.LoanClosedError = exports.InsufficientPaymentError = exports.AuthorizationError = exports.AuthenticationError = exports.NotFoundError = exports.CustomValidationError = void 0;
// Custom Error classes
class CustomValidationError extends Error {
    constructor(message, field) {
        super(message);
        this.field = field;
        this.name = 'ValidationError';
    }
}
exports.CustomValidationError = CustomValidationError;
class NotFoundError extends Error {
    constructor(resource, id) {
        super(`${resource} with id ${id} not found`);
        this.name = 'NotFoundError';
    }
}
exports.NotFoundError = NotFoundError;
class AuthenticationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'AuthenticationError';
    }
}
exports.AuthenticationError = AuthenticationError;
class AuthorizationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'AuthorizationError';
    }
}
exports.AuthorizationError = AuthorizationError;
// Payment-related Error classes
class InsufficientPaymentError extends Error {
    constructor(required, provided) {
        super(`Insufficient payment: required ${required}, provided ${provided}`);
        this.name = 'InsufficientPaymentError';
    }
}
exports.InsufficientPaymentError = InsufficientPaymentError;
class LoanClosedError extends Error {
    constructor(loanId) {
        super(`Loan ${loanId} is already closed`);
        this.name = 'LoanClosedError';
    }
}
exports.LoanClosedError = LoanClosedError;
class InvalidTransactionError extends Error {
    constructor(message) {
        super(message);
        this.name = 'InvalidTransactionError';
    }
}
exports.InvalidTransactionError = InvalidTransactionError;
class ScheduleNotFoundError extends Error {
    constructor(loanId) {
        super(`Payment schedule not found for loan ${loanId}`);
        this.name = 'ScheduleNotFoundError';
    }
}
exports.ScheduleNotFoundError = ScheduleNotFoundError;
// Per-period interest related Error classes
class InterestAccrualError extends Error {
    constructor(loanId, message) {
        super(`Interest accrual failed for loan ${loanId}: ${message}`);
        this.name = 'InterestAccrualError';
    }
}
exports.InterestAccrualError = InterestAccrualError;
class InvalidPeriodError extends Error {
    constructor(calculationType) {
        super(`Invalid period calculation for type: ${calculationType}`);
        this.name = 'InvalidPeriodError';
    }
}
exports.InvalidPeriodError = InvalidPeriodError;
//# sourceMappingURL=index.js.map