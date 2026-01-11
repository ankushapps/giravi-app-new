# Implementation Plan

- [x] 1. Setup MUI dependencies and remove Tailwind CSS





  - Install @mui/material, @mui/icons-material, @emotion/react, and @emotion/styled packages
  - Remove tailwindcss, autoprefixer, and postcss from package.json
  - Delete tailwind.config.js and postcss.config.js files
  - Update index.css to remove Tailwind directives (@tailwind base, @tailwind components, @tailwind utilities)
  - Remove tailwind-merge dependency
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Create custom MUI theme configuration




  - [x] 2.1 Create theme directory structure (src/theme/)


    - Create src/theme/palette.ts with primary, secondary, error, warning, success, info, background, and text colors
    - Create src/theme/typography.ts with Inter font family and all typography variants (h1-h6, body1-2, button, caption)
    - Create src/theme/components.ts with MUI component overrides for Button, TextField, Card, and Drawer
    - Create src/theme/breakpoints.ts with responsive breakpoint definitions
    - Create src/theme/index.ts to export the complete theme object
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 3. Integrate MUI theme into application




  - [x] 3.1 Update App.tsx to wrap application with ThemeProvider





    - Import ThemeProvider from @mui/material/styles
    - Import CssBaseline from @mui/material
    - Import custom theme from ./theme
    - Wrap Router and AuthProvider with ThemeProvider and add CssBaseline
    - _Requirements: 2.1, 2.2, 2.3, 2.4_
-

- [x] 4. Migrate Layout component to MUI





  - [x] 4.1 Replace layout structure with MUI components

    - Replace fixed header div with MUI AppBar and Toolbar components
    - Replace bottom navigation div with MUI BottomNavigation and BottomNavigationAction components
    - Replace main content div with MUI Box and Container components
    - Update navigation items to use MUI icons from @mui/icons-material (HomeIcon, PeopleIcon, CreditCardIcon, DescriptionIcon, PersonIcon)
    - Remove all Tailwind className attributes from Layout component
    - Implement proper spacing using theme.spacing() and sx prop
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 7.1, 7.4_


  - [x] 4.2 Update loading states in ProtectedRoute and PublicRoute

    - Replace Tailwind loading spinner with MUI CircularProgress component
    - Use MUI Box component for centering with sx prop
    - Replace Tailwind Typography with MUI Typography component
    - _Requirements: 10.1, 10.5_

- [x] 5. Migrate authentication pages to MUI




  - [x] 5.1 Update LoginForm component


    - Replace form container div with MUI Paper or Card component
    - Replace input elements with MUI TextField components
    - Replace button with MUI Button component with loading state using CircularProgress
    - Replace error messages with MUI Alert component
    - Remove all Tailwind className attributes
    - Ensure mobile responsiveness using MUI Grid or Stack
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 6. Create notification system with MUI Snackbar






  - [x] 6.1 Create useNotification custom hook

    - Create src/hooks/useNotification.ts with state management for Snackbar
    - Implement showNotification function with message and severity parameters
    - Export hook for use in components
    - _Requirements: 8.1, 8.2, 8.3, 8.4_


  - [x] 6.2 Create NotificationProvider component

    - Create src/components/common/NotificationProvider.tsx
    - Implement Snackbar with Alert component
    - Create context to share notification function across app
    - Wrap application with NotificationProvider in App.tsx
    - _Requirements: 8.1, 8.2, 8.3, 8.4_


  - [x] 6.3 Replace react-hot-toast with MUI Snackbar

    - Remove react-hot-toast import from all components
    - Replace toast.success() calls with showNotification(message, 'success')
    - Replace toast.error() calls with showNotification(message, 'error')
    - Replace toast.warning() calls with showNotification(message, 'warning')
    - Replace toast.info() calls with showNotification(message, 'info')
    - Remove Toaster component from App.tsx
    - Remove react-hot-toast from package.json dependencies
    - _Requirements: 8.5_


- [x] 7. Migrate CustomerCard component to MUI



  - [x] 7.1 Update CustomerCard with MUI components


    - Replace outer div with MUI Card component
    - Add CardActionArea for click interaction
    - Replace inner divs with CardContent, Stack, and Box components
    - Replace User icon with PersonIcon from @mui/icons-material
    - Replace Phone icon with PhoneIcon from @mui/icons-material
    - Add Avatar component with primary.light background color
    - Replace h3 with MUI Typography variant="h6"
    - Replace p with MUI Typography variant="body2" color="text.secondary"
    - Remove all Tailwind className attributes
    - Implement hover effect using sx prop
    - _Requirements: 5.1, 5.2, 5.3, 7.2, 7.3_

- [x] 8. Migrate Customers page to MUI




  - [x] 8.1 Update Customers page layout


    - Replace page container div with MUI Container component
    - Replace customer grid with MUI Grid or Stack component
    - Update page title with MUI Typography variant="h4"
    - Add proper spacing using theme.spacing() in sx prop
    - Implement loading state with MUI CircularProgress or Skeleton components
    - Implement empty state with MUI Typography and appropriate icon
    - Remove all Tailwind className attributes
    - _Requirements: 5.4, 7.1, 7.2, 10.1, 10.2, 10.5_
- [x] 9. Migrate AddCustomer form to MUI




- [ ] 9. Migrate AddCustomer form to MUI

  - [x] 9.1 Update form structure and basic fields


    - Replace page container div with MUI Container component
    - Replace back button with MUI IconButton using ArrowBackIcon
    - Replace page title with MUI Typography variant="h5"
    - Replace all input elements with MUI TextField components (firstName, middleName, lastName, mobile, alternateNumber, email)
    - Set fullWidth prop on all TextField components
    - Use error and helperText props for validation messages
    - Replace textarea elements with MUI TextField with multiline prop (address, note)
    - Remove all Tailwind className attributes from form fields
    - _Requirements: 4.1, 4.2, 4.4, 7.1, 7.2, 7.3_

  - [x] 9.2 Create custom file upload component







    - Create src/components/common/FileUploadField.tsx component
    - Use MUI Box with border styling for container
    - Use MUI Stack for layout of icon, label, and button
    - Use MUI Button component="label" for file input trigger
    - Use MUI CircularProgress for upload loading state
    - Use appropriate MUI icons (DescriptionIcon, UploadIcon)
    - Display file name with MUI Typography and CheckCircleIcon when uploaded
    - _Requirements: 4.3, 7.1, 7.2_


  - [x] 9.3 Integrate file upload component in AddCustomer

    - Replace Aadhar card upload section with FileUploadField component
    - Replace PAN card upload section with FileUploadField component
    - Remove lucide-react icons (FileText, CreditCard, Loader2, Upload)
    - Update file upload handlers to work with new component
    - _Requirements: 4.3_

  - [x] 9.4 Update form submission and error handling


    - Replace submit button with MUI Button variant="contained" size="large"
    - Add MUI CircularProgress to button during submission
    - Replace error message div with MUI Alert severity="error"
    - Ensure button is touch-friendly (minHeight 48px from theme)
    - Remove all remaining Tailwind className attributes
    - _Requirements: 4.4, 9.1_

- [x] 10. Migrate Loans page to MUI




  - [x] 10.1 Update Loans page layout


    - Replace page container div with MUI Container component
    - Update page title with MUI Typography variant="h4"
    - Replace loan list/grid with MUI Grid or Stack component
    - Implement loading state with MUI CircularProgress or Skeleton components
    - Implement empty state with MUI Typography and appropriate icon
    - Remove all Tailwind className attributes
    - _Requirements: 5.5, 7.1, 7.2, 10.1, 10.2, 10.5_

  - [x] 10.2 Create LoanCard component with MUI


    - Create src/components/loans/LoanCard.tsx if it doesn't exist
    - Use MUI Card, CardActionArea, and CardContent components
    - Use MUI Typography for loan details
    - Use MUI Chip for loan status display
    - Use appropriate MUI icons for loan information
    - Implement click interaction for navigation to loan details
    - _Requirements: 5.1, 5.2, 5.3, 7.2, 7.3_


- [x] 11. Migrate AddLoan form to MUI


  - [x] 11.1 Update LoanForm component structure


    - Replace form container with MUI Container and Paper components
    - Replace all input elements with MUI TextField components
    - Replace select elements with MUI Select and MenuItem components
    - Use MUI FormControl and InputLabel for select fields
    - Update form section headings with MUI Typography variant="h6"
    - Remove all Tailwind className attributes
    - _Requirements: 4.1, 4.2, 4.4, 4.5, 7.1, 7.2_

  - [x] 11.2 Update ItemManager component


    - Replace item list with MUI List and ListItem components
    - Replace add item button with MUI Button or IconButton
    - Replace remove item button with MUI IconButton using DeleteIcon
    - Use MUI Divider between items
    - Update item fields with MUI TextField components
    - Remove all Tailwind className attributes
    - _Requirements: 4.1, 4.2, 7.1, 7.2_

  - [x] 11.3 Update AddLoan page


    - Replace page container with MUI Container component
    - Replace back button with MUI IconButton using ArrowBackIcon
    - Update page title with MUI Typography variant="h5"
    - Replace submit button with MUI Button variant="contained" size="large"
    - Add loading state with MUI CircularProgress
    - Remove all Tailwind className attributes
    - _Requirements: 4.4, 7.1, 7.2, 9.1_


- [x] 12. Migrate Dashboard page to MUI



  - [x] 12.1 Update Dashboard layout

    - Replace page container with MUI Container component
    - Update page title with MUI Typography variant="h4"
    - Replace stat cards with MUI Card and CardContent components
    - Use MUI Grid for responsive card layout
    - Use MUI Typography for stat values and labels
    - Add appropriate MUI icons for each stat
    - Remove all Tailwind className attributes
    - _Requirements: 5.1, 5.2, 7.1, 7.2, 7.3_

- [x] 13. Migrate LoanDetails page to MUI





  - [x] 13.1 Update LoanDetails layout

    - Replace page container with MUI Container component
    - Replace back button with MUI IconButton using ArrowBackIcon
    - Update page title with MUI Typography variant="h5"
    - Replace detail sections with MUI Card and CardContent components
    - Use MUI Typography for labels and values
    - Use MUI Chip for status display
    - Use MUI Divider between sections
    - Remove all Tailwind className attributes
    - _Requirements: 5.1, 5.2, 7.1, 7.2, 7.3_


  - [x] 13.2 Update transaction list

    - Replace transaction list with MUI List and ListItem components
    - Use MUI ListItemText for transaction details
    - Use MUI Typography for amounts and dates
    - Add MUI Divider between transactions
    - Implement empty state with MUI Typography

    - _Requirements: 5.4, 7.2, 10.2_


- [x] 14. Migrate Account page to MUI



  - [x] 14.1 Update Account page

    - Replace page container with MUI Container component
    - Update page title with MUI Typography variant="h4"
    - Replace profile card with MUI Card and CardContent components
    - Use MUI Typography for labels and values
    - Replace logout button with MUI Button variant="contained" color="error"
    - Remove all Tailwind className attributes
    - _Requirements: 5.1, 5.2, 7.1, 7.2_
-

- [x] 15. Migrate Dues page to MUI



  - [x] 15.1 Update Dues page


    - Replace page container with MUI Container component
    - Update page title with MUI Typography variant="h4"
    - Update placeholder text with MUI Typography variant="body1"
    - Remove all Tailwind className attributes
    - _Requirements: 7.1, 7.2_
-

- [x] 16. Update remaining utility components





  - [x] 16.1 Remove Toast.tsx utility file

    - Delete src/components/common/Toast.tsx or src/utils/Toast.tsx if it exists
    - Verify no components are importing from this file
    - _Requirements: 8.5_


  - [x] 16.2 Update any remaining components with Tailwind classes

    - Search codebase for className attributes with Tailwind classes
    - Replace with appropriate MUI components and sx prop styling
    - Remove lucide-react imports and replace with @mui/icons-material
    - _Requirements: 5.3, 7.1, 7.4_

- [-] 17. Final cleanup and testing



  - [ ] 17.1 Remove Tailwind configuration and dependencies





    - Verify tailwind.config.js is deleted
    - Verify postcss.config.js is deleted
    - Verify tailwindcss, autoprefixer, and postcss are removed from package.json devDependencies
    - Verify tailwind-merge is removed from package.json dependencies
    - Run npm install to update package-lock.json
    - _Requirements: 1.2, 1.4_

  - [ ] 17.2 Clean up index.css
    - Verify all Tailwind directives are removed
    - Keep only global styles and MUI theme overrides if needed
    - Remove any unused CSS classes
    - _Requirements: 1.3_

  - [ ] 17.3 Verify no Tailwind classes remain
    - Search entire codebase for common Tailwind patterns (bg-, text-, flex, grid, etc.)
    - Replace any remaining Tailwind classes with MUI equivalents
    - _Requirements: 1.5, 7.4_

  - [ ] 17.4 Test application functionality
    - Test all pages load without errors
    - Test all forms submit correctly
    - Test navigation works on mobile and desktop
    - Test file uploads work correctly
    - Test notifications display properly
    - Verify responsive design at mobile (375px), tablet (768px), and desktop (1024px+) breakpoints
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [ ] 17.5 Verify accessibility
    - Test keyboard navigation through all pages
    - Verify all interactive elements are keyboard accessible
    - Check that focus indicators are visible
    - Verify touch targets are at least 48x48 pixels
    - _Requirements: 9.1, 9.2, 9.4_
