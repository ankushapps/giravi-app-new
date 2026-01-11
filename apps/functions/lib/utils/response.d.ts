import { Response } from 'express';
export declare const sendSuccess: <T>(res: Response, data: T, statusCode?: number) => void;
export declare const sendError: (res: Response, code: string, message: string, statusCode?: number, details?: any) => void;
//# sourceMappingURL=response.d.ts.map