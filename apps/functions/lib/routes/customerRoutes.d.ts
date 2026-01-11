declare const router: import("express-serve-static-core").Router;
/**
 * @route PUT /v1/customers/:id/documents
 * @desc Update customer documents (Aadhar and PAN cards)
 * @access Protected (requires authentication)
 * @param id - Customer ID
 * @files aadharCard - Aadhar card image/PDF (optional)
 * @files panCard - PAN card image/PDF (optional)
 */
export default router;
//# sourceMappingURL=customerRoutes.d.ts.map