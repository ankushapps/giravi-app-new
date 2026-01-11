"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateClosureInput = exports.validateTopUpInput = exports.validateTransactionInput = exports.validateInterestCalculationInput = exports.validateCustomerInput = exports.interestCalculationSchema = exports.validateItemImages = exports.validateCustomerFiles = exports.validateFileSize = exports.validateFileType = exports.closureSchema = exports.topUpSchema = exports.transactionCreateSchema = exports.loanCreateSchema = exports.itemSchema = exports.customerCreateSchema = void 0;
const joi_1 = __importDefault(require("joi"));
// Customer validation schemas
exports.customerCreateSchema = joi_1.default.object({
    firstName: joi_1.default.string().trim().min(1).max(50).required()
        .messages({
        'string.empty': 'First name is required',
        'string.min': 'First name must be at least 1 character long',
        'string.max': 'First name cannot exceed 50 characters'
    }),
    middleName: joi_1.default.string().trim().max(50).optional().allow('')
        .messages({
        'string.max': 'Middle name cannot exceed 50 characters'
    }),
    lastName: joi_1.default.string().trim().min(1).max(50).required()
        .messages({
        'string.empty': 'Last name is required',
        'string.min': 'Last name must be at least 1 character long',
        'string.max': 'Last name cannot exceed 50 characters'
    }),
    address: joi_1.default.string().trim().min(0).max(500).required()
        .messages({
        'string.empty': 'Address is required',
        'string.min': 'Address must be at least 10 characters long',
        'string.max': 'Address cannot exceed 500 characters'
    }),
    mobile: joi_1.default.string().pattern(/^[+]?[0-9\s\-\(\)]{10,15}$/).required()
        .messages({
        'string.pattern.base': 'Mobile number must be a valid phone number (10-15 digits)',
        'string.empty': 'Mobile number is required'
    }),
    alternateNumber: joi_1.default.string().pattern(/^[+]?[0-9\s\-\(\)]{10,15}$/).optional().allow('')
        .messages({
        'string.pattern.base': 'Alternate number must be a valid phone number (10-15 digits)'
    }),
    email: joi_1.default.string().email().max(100).optional().allow('')
        .messages({
        'string.email': 'Email must be a valid email address',
        'string.max': 'Email cannot exceed 100 characters'
    }),
    note: joi_1.default.string().trim().max(1000).optional().allow('')
        .messages({
        'string.max': 'Note cannot exceed 1000 characters'
    })
});
// Item validation schema
exports.itemSchema = joi_1.default.object({
    itemName: joi_1.default.string().trim().min(1).max(100).required()
        .messages({
        'string.empty': 'Item name is required',
        'string.min': 'Item name must be at least 1 character long',
        'string.max': 'Item name cannot exceed 100 characters'
    }),
    itemType: joi_1.default.string().trim().min(1).max(50).required()
        .messages({
        'string.empty': 'Item type is required',
        'string.min': 'Item type must be at least 1 character long',
        'string.max': 'Item type cannot exceed 50 characters'
    }),
    itemWorth: joi_1.default.number().positive().precision(2).required()
        .messages({
        'number.positive': 'Item worth must be a positive number',
        'number.base': 'Item worth must be a valid number',
        'any.required': 'Item worth is required'
    }),
    netWeight: joi_1.default.number().positive().precision(3).required()
        .messages({
        'number.positive': 'Net weight must be a positive number',
        'number.base': 'Net weight must be a valid number',
        'any.required': 'Net weight is required'
    }),
    grossWeight: joi_1.default.number().positive().precision(3).required()
        .messages({
        'number.positive': 'Gross weight must be a positive number',
        'number.base': 'Gross weight must be a valid number',
        'any.required': 'Gross weight is required'
    }),
    itemImageUrl: joi_1.default.string().uri().optional().allow('', null)
        .messages({
        'string.uri': 'Item image URL must be a valid URL'
    })
}).custom((value, helpers) => {
    if (value.grossWeight < value.netWeight) {
        return helpers.error('custom.grossWeightLessThanNet');
    }
    return value;
}).messages({
    'custom.grossWeightLessThanNet': 'Gross weight must be greater than or equal to net weight'
});
// Loan validation schema
exports.loanCreateSchema = joi_1.default.object({
    customerId: joi_1.default.string().trim().min(1).required()
        .messages({
        'string.empty': 'Customer ID is required',
        'any.required': 'Customer ID is required'
    }),
    customerFullName: joi_1.default.string().trim().required(),
    customerMobile: joi_1.default.string().trim().required(),
    loanDate: joi_1.default.string().isoDate().required()
        .messages({
        'string.isoDate': 'Loan date must be a valid ISO date string',
        'any.required': 'Loan date is required'
    }),
    tenureType: joi_1.default.string().valid('days', 'months').required()
        .messages({
        'any.only': 'Tenure type must be either "days" or "months"',
        'any.required': 'Tenure type is required'
    }),
    tenure: joi_1.default.number().integer().positive().required()
        .messages({
        'number.integer': 'Tenure must be a whole number',
        'number.positive': 'Tenure must be a positive number',
        'any.required': 'Tenure is required'
    }),
    interestCalculationType: joi_1.default.string().valid('daywise', '15-day wise', 'monthly').required()
        .messages({
        'any.only': 'Interest calculation type must be "daywise", "15-day wise", or "monthly"',
        'any.required': 'Interest calculation type is required'
    }),
    interestRate: joi_1.default.number().positive().precision(2).max(100).required()
        .messages({
        'number.positive': 'Interest rate must be a positive number',
        'number.max': 'Interest rate cannot exceed 100%',
        'any.required': 'Interest rate is required'
    }),
    interestType: joi_1.default.string().valid('simple', 'compound').required()
        .messages({
        'any.only': 'Interest type must be either "simple" or "compound"',
        'any.required': 'Interest type is required'
    }),
    items: joi_1.default.array().items(exports.itemSchema).min(1).required()
        .messages({
        'array.min': 'At least one item is required',
        'any.required': 'Items are required'
    }),
    loanAmount: joi_1.default.number().positive().precision(2).required()
        .messages({
        'number.positive': 'Loan amount must be a positive number',
        'number.base': 'Loan amount must be a valid number',
        'any.required': 'Loan amount is required'
    })
});
// Transaction validation schema
exports.transactionCreateSchema = joi_1.default.object({
    transactionType: joi_1.default.string().valid('interest payment', 'principal payment', 'top-up', 'loan creation', 'closure').required()
        .messages({
        'any.only': 'Transaction type must be "interest payment", "principal payment", "top-up", "loan creation", or "closure"',
        'any.required': 'Transaction type is required'
    }),
    date: joi_1.default.string().isoDate().required()
        .messages({
        'string.isoDate': 'Transaction date must be a valid ISO date string',
        'any.required': 'Transaction date is required'
    }),
    amount: joi_1.default.number().positive().precision(2).required()
        .messages({
        'number.positive': 'Transaction amount must be a positive number',
        'any.required': 'Transaction amount is required'
    }),
    paidBy: joi_1.default.string().valid('cash', 'UPI', 'card', 'bank transfer').required()
        .messages({
        'any.only': 'Payment method must be "cash", "UPI", "card", or "bank transfer"',
        'any.required': 'Payment method is required'
    }),
    note: joi_1.default.string().trim().max(500).optional().allow('')
        .messages({
        'string.max': 'Note cannot exceed 500 characters'
    })
});
// Top-up validation schema
exports.topUpSchema = joi_1.default.object({
    topUpAmount: joi_1.default.number().positive().precision(2).required()
        .messages({
        'number.positive': 'Top-up amount must be a positive number',
        'number.base': 'Top-up amount must be a valid number',
        'any.required': 'Top-up amount is required'
    }),
    transaction: joi_1.default.object({
        date: joi_1.default.string().isoDate().required()
            .messages({
            'string.isoDate': 'Transaction date must be a valid ISO date string',
            'any.required': 'Transaction date is required'
        }),
        paidBy: joi_1.default.string().valid('cash', 'UPI', 'card', 'bank transfer').required()
            .messages({
            'any.only': 'Payment method must be "cash", "UPI", "card", or "bank transfer"',
            'any.required': 'Payment method is required'
        }),
        note: joi_1.default.string().trim().max(500).optional().allow('')
            .messages({
            'string.max': 'Note cannot exceed 500 characters'
        })
    }).required()
        .messages({
        'any.required': 'Transaction details are required'
    })
});
// Closure validation schema
exports.closureSchema = joi_1.default.object({
    closureAmount: joi_1.default.number().positive().precision(2).required()
        .messages({
        'number.positive': 'Closure amount must be a positive number',
        'number.base': 'Closure amount must be a valid number',
        'any.required': 'Closure amount is required'
    }),
    transaction: joi_1.default.object({
        date: joi_1.default.string().isoDate().required()
            .messages({
            'string.isoDate': 'Transaction date must be a valid ISO date string',
            'any.required': 'Transaction date is required'
        }),
        paidBy: joi_1.default.string().valid('cash', 'UPI', 'card', 'bank transfer').required()
            .messages({
            'any.only': 'Payment method must be "cash", "UPI", "card", or "bank transfer"',
            'any.required': 'Payment method is required'
        }),
        note: joi_1.default.string().trim().max(500).optional().allow('')
            .messages({
            'string.max': 'Note cannot exceed 500 characters'
        })
    }).required()
        .messages({
        'any.required': 'Transaction details are required'
    })
});
// File validation utilities
const validateFileType = (file) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    return allowedMimeTypes.includes(file.mimetype);
};
exports.validateFileType = validateFileType;
const validateFileSize = (file, maxSizeInMB = 5) => {
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
    return file.size <= maxSizeInBytes;
};
exports.validateFileSize = validateFileSize;
// Custom validation functions
const validateCustomerFiles = (files, requireBoth = true) => {
    const errors = [];
    // Check if at least one document is provided when not requiring both
    if (!requireBoth && (!files.aadharCard || files.aadharCard.length === 0) && (!files.panCard || files.panCard.length === 0)) {
        errors.push('At least one document (Aadhar card or PAN card) is required');
        return { isValid: false, errors };
    }
    // Check Aadhar card if provided
    if (files.aadharCard && files.aadharCard.length > 0) {
        const aadharFile = files.aadharCard[0];
        if (!(0, exports.validateFileType)(aadharFile)) {
            errors.push('Aadhar card must be a valid image file (JPEG, PNG) or PDF');
        }
        if (!(0, exports.validateFileSize)(aadharFile)) {
            errors.push('Aadhar card file size must be less than 5MB');
        }
    }
    else if (requireBoth) {
        errors.push('Aadhar card image is required');
    }
    // Check PAN card if provided
    if (files.panCard && files.panCard.length > 0) {
        const panFile = files.panCard[0];
        if (!(0, exports.validateFileType)(panFile)) {
            errors.push('PAN card must be a valid image file (JPEG, PNG) or PDF');
        }
        if (!(0, exports.validateFileSize)(panFile)) {
            errors.push('PAN card file size must be less than 5MB');
        }
    }
    else if (requireBoth) {
        errors.push('PAN card image is required');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
};
exports.validateCustomerFiles = validateCustomerFiles;
const validateItemImages = (files) => {
    const errors = [];
    if (!files || files.length === 0) {
        errors.push('At least one item image is required');
        return { isValid: false, errors };
    }
    files.forEach((file, index) => {
        if (!(0, exports.validateFileType)(file)) {
            errors.push(`Item image ${index + 1} must be a valid image file (JPEG, PNG) or PDF`);
        }
        if (!(0, exports.validateFileSize)(file)) {
            errors.push(`Item image ${index + 1} file size must be less than 5MB`);
        }
    });
    return {
        isValid: errors.length === 0,
        errors
    };
};
exports.validateItemImages = validateItemImages;
// Interest calculation validation schema
exports.interestCalculationSchema = joi_1.default.object({
    principal: joi_1.default.number().positive().max(10000000).required()
        .messages({
        'number.positive': 'Principal amount must be greater than zero',
        'number.max': 'Principal amount cannot exceed 1 crore',
        'any.required': 'Principal amount is required'
    }),
    interestRate: joi_1.default.number().positive().max(100).required()
        .messages({
        'number.positive': 'Interest rate must be greater than zero',
        'number.max': 'Interest rate cannot exceed 100%',
        'any.required': 'Interest rate is required'
    }),
    tenure: joi_1.default.number().integer().positive().required()
        .messages({
        'number.integer': 'Tenure must be a whole number',
        'number.positive': 'Tenure must be greater than zero',
        'any.required': 'Tenure is required'
    }),
    tenureType: joi_1.default.string().valid('days', 'months').required()
        .messages({
        'any.only': 'Tenure type must be either "days" or "months"',
        'any.required': 'Tenure type is required'
    }),
    interestType: joi_1.default.string().valid('simple', 'compound').required()
        .messages({
        'any.only': 'Interest type must be either "simple" or "compound"',
        'any.required': 'Interest type is required'
    }),
    calculationType: joi_1.default.string().valid('daywise', '15-day wise', 'monthly').required()
        .messages({
        'any.only': 'Calculation type must be "daywise", "15-day wise", or "monthly"',
        'any.required': 'Calculation type is required'
    })
}).custom((value, helpers) => {
    // Custom validation for tenure limits
    if (value.tenureType === 'days' && value.tenure > 3650) {
        return helpers.error('custom.tenureTooLong');
    }
    if (value.tenureType === 'months' && value.tenure > 120) {
        return helpers.error('custom.tenureTooLong');
    }
    return value;
}).messages({
    'custom.tenureTooLong': 'Tenure cannot exceed 10 years'
});
// Validate customer input using Joi schema
const validateCustomerInput = (customerData) => {
    const { error } = exports.customerCreateSchema.validate(customerData, { abortEarly: false });
    if (!error) {
        return { isValid: true, errors: [] };
    }
    const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
    }));
    return { isValid: false, errors };
};
exports.validateCustomerInput = validateCustomerInput;
// Validate interest calculation input using Joi schema
const validateInterestCalculationInput = (data) => {
    const { error } = exports.interestCalculationSchema.validate(data, { abortEarly: false });
    if (!error) {
        return { isValid: true, errors: [] };
    }
    const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
    }));
    return { isValid: false, errors };
};
exports.validateInterestCalculationInput = validateInterestCalculationInput;
// Validate transaction input using Joi schema
const validateTransactionInput = (data) => {
    const { error } = exports.transactionCreateSchema.validate(data, { abortEarly: false });
    if (!error) {
        return { isValid: true, errors: [] };
    }
    const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
    }));
    return { isValid: false, errors };
};
exports.validateTransactionInput = validateTransactionInput;
// Validate top-up input using Joi schema
const validateTopUpInput = (data) => {
    const { error } = exports.topUpSchema.validate(data, { abortEarly: false });
    if (!error) {
        return { isValid: true, errors: [] };
    }
    const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
    }));
    return { isValid: false, errors };
};
exports.validateTopUpInput = validateTopUpInput;
// Validate closure input using Joi schema
const validateClosureInput = (data) => {
    const { error } = exports.closureSchema.validate(data, { abortEarly: false });
    if (!error) {
        return { isValid: true, errors: [] };
    }
    const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
    }));
    return { isValid: false, errors };
};
exports.validateClosureInput = validateClosureInput;
//# sourceMappingURL=validation.js.map