"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdminAccess = exports.requireTenantAccess = exports.validateTenantId = exports.extractTenantId = exports.authenticateUser = exports.errorHandler = void 0;
// Middleware exports for easy importing
var errorHandler_1 = require("./errorHandler");
Object.defineProperty(exports, "errorHandler", { enumerable: true, get: function () { return errorHandler_1.errorHandler; } });
var auth_1 = require("./auth");
Object.defineProperty(exports, "authenticateUser", { enumerable: true, get: function () { return auth_1.authenticateUser; } });
Object.defineProperty(exports, "extractTenantId", { enumerable: true, get: function () { return auth_1.extractTenantId; } });
Object.defineProperty(exports, "validateTenantId", { enumerable: true, get: function () { return auth_1.validateTenantId; } });
Object.defineProperty(exports, "requireTenantAccess", { enumerable: true, get: function () { return auth_1.requireTenantAccess; } });
Object.defineProperty(exports, "requireAdminAccess", { enumerable: true, get: function () { return auth_1.requireAdminAccess; } });
//# sourceMappingURL=index.js.map