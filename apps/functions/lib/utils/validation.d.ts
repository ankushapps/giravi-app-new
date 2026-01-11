import Joi from 'joi';
import { CustomerInput, ValidationResult } from '../types';
export declare const customerCreateSchema: Joi.ObjectSchema<any>;
export declare const itemSchema: Joi.ObjectSchema<any>;
export declare const loanCreateSchema: Joi.ObjectSchema<any>;
export declare const transactionCreateSchema: Joi.ObjectSchema<any>;
export declare const topUpSchema: Joi.ObjectSchema<any>;
export declare const closureSchema: Joi.ObjectSchema<any>;
export declare const validateFileType: (file: Express.Multer.File) => boolean;
export declare const validateFileSize: (file: Express.Multer.File, maxSizeInMB?: number) => boolean;
export declare const validateCustomerFiles: (files: any, requireBoth?: boolean) => {
    isValid: boolean;
    errors: string[];
};
export declare const validateItemImages: (files: Express.Multer.File[]) => {
    isValid: boolean;
    errors: string[];
};
export declare const interestCalculationSchema: Joi.ObjectSchema<any>;
export declare const validateCustomerInput: (customerData: CustomerInput) => ValidationResult;
export declare const validateInterestCalculationInput: (data: any) => ValidationResult;
export declare const validateTransactionInput: (data: any) => ValidationResult;
export declare const validateTopUpInput: (data: any) => ValidationResult;
export declare const validateClosureInput: (data: any) => ValidationResult;
//# sourceMappingURL=validation.d.ts.map