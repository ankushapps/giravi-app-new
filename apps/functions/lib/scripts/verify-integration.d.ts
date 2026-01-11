#!/usr/bin/env node
/**
 * Integration verification script for Giravi Backend API
 * This script verifies that all components are properly integrated and working
 */
declare class IntegrationVerifier {
    private results;
    verify(): Promise<void>;
    private verifyFirebaseAdmin;
    private verifyFirestore;
    private verifyCloudStorage;
    private verifyAuthentication;
    private verifyEnvironmentVariables;
    private verifyDependencies;
    private addResult;
    private printResults;
}
export { IntegrationVerifier };
//# sourceMappingURL=verify-integration.d.ts.map