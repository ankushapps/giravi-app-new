"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const customerRoutes_1 = __importDefault(require("./customerRoutes"));
const loanRoutes_1 = __importDefault(require("./loanRoutes"));
const dashboardRoutes_1 = __importDefault(require("./dashboardRoutes"));
const invoiceRoutes_1 = __importDefault(require("./invoiceRoutes"));
const router = (0, express_1.Router)();
// Apply authentication middleware to all routes
// This ensures all API endpoints require valid Firebase authentication
router.use(auth_1.authenticateUser);
// File upload routes (protected)
// router.use('/files', uploadFileRoutes);
// Customer routes (protected)
router.use('/customers', customerRoutes_1.default);
// Loan routes (protected)
router.use('/loans', loanRoutes_1.default);
// Dashboard routes (protected)
router.use('/dashboard', dashboardRoutes_1.default);
// Invoice routes (protected)
router.use('/invoices', invoiceRoutes_1.default);
exports.default = router;
//# sourceMappingURL=index.js.map