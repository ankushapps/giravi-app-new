# Requirements Document

## Introduction

This feature involves migrating the Giravi Admin Dashboard from Tailwind CSS to Material-UI (MUI) to improve maintainability, provide a more polished and professional design system, and enable better theming capabilities. The current implementation has inconsistent styling, suboptimal font sizes, and a clunky structure that makes maintenance difficult. MUI will provide a comprehensive component library with built-in accessibility, responsive design, and a cohesive design language.

## Requirements

### Requirement 1: Replace Tailwind CSS with Material-UI

**User Story:** As a developer, I want to replace Tailwind CSS with Material-UI, so that I have access to a comprehensive component library with better maintainability and consistent design patterns.

#### Acceptance Criteria

1. WHEN the project is configured THEN Material-UI core, icons, and emotion styling libraries SHALL be installed as dependencies
2. WHEN Tailwind CSS configuration is removed THEN all Tailwind-related files (tailwind.config.js, postcss.config.js) SHALL be deleted
3. WHEN the index.css file is updated THEN it SHALL only contain MUI theme overrides and custom styles, not Tailwind directives
4. WHEN the package.json is updated THEN Tailwind CSS and its dependencies SHALL be removed from dependencies
5. IF the application builds THEN there SHALL be no Tailwind-related errors or warnings

### Requirement 2: Implement Custom MUI Theme

**User Story:** As a designer, I want a custom MUI theme with proper typography, colors, and spacing, so that the application has a consistent and professional appearance across all pages.

#### Acceptance Criteria

1. WHEN a theme configuration is created THEN it SHALL define primary, secondary, error, warning, info, and success color palettes
2. WHEN typography is configured THEN it SHALL include proper font families (Inter or similar), font sizes, and font weights for all heading and body text variants
3. WHEN spacing and breakpoints are defined THEN they SHALL support responsive design for mobile, tablet, and desktop viewports
4. WHEN component overrides are applied THEN buttons, inputs, cards, and other common components SHALL have consistent styling
5. IF dark mode support is needed THEN the theme SHALL support both light and dark mode variants

### Requirement 3: Migrate Layout Components

**User Story:** As a user, I want the application layout (sidebar, header, navigation) to use MUI components, so that navigation is intuitive and responsive across all devices.

#### Acceptance Criteria

1. WHEN the App.tsx layout is updated THEN it SHALL use MUI's Drawer component for the sidebar navigation
2. WHEN the sidebar is rendered on mobile THEN it SHALL be collapsible and overlay the content
3. WHEN the sidebar is rendered on desktop THEN it SHALL be persistent and push content to the right
4. WHEN navigation items are clicked THEN they SHALL use MUI ListItem and ListItemButton components with proper active states
5. WHEN the header/app bar is rendered THEN it SHALL use MUI AppBar component with proper elevation and positioning

### Requirement 4: Migrate Form Components

**User Story:** As a loan officer, I want forms (customer creation, loan creation) to use MUI form components, so that data entry is easier with better validation feedback and improved mobile experience.

#### Acceptance Criteria

1. WHEN the AddCustomer form is rendered THEN all input fields SHALL use MUI TextField components
2. WHEN form validation errors occur THEN they SHALL be displayed using MUI's built-in error states and helper text
3. WHEN file upload inputs are rendered THEN they SHALL use MUI Button with proper file input styling
4. WHEN form buttons are rendered THEN they SHALL use MUI Button component with appropriate variants (contained, outlined, text)
5. WHEN the AddLoan form is rendered THEN it SHALL use MUI TextField, Select, and other form components consistently
6. IF a form has multiple sections THEN it SHALL use MUI Accordion or Stepper components for better organization

### Requirement 5: Migrate List and Card Components

**User Story:** As a loan officer, I want customer and loan lists to use MUI components, so that information is displayed in a clean, organized, and scannable format.

#### Acceptance Criteria

1. WHEN the Customers page displays customer cards THEN they SHALL use MUI Card, CardContent, and CardActions components
2. WHEN customer information is displayed THEN it SHALL use MUI Typography components with appropriate variants
3. WHEN icons are displayed THEN they SHALL use MUI Icons (@mui/icons-material) instead of Lucide React
4. WHEN lists are rendered THEN they SHALL use MUI List, ListItem, and ListItemText components
5. WHEN the Loans page displays loan information THEN it SHALL use MUI DataGrid or Table components for better data presentation

### Requirement 6: Migrate Authentication Pages

**User Story:** As a user, I want the login page to use MUI components, so that authentication is presented in a professional and accessible manner.

#### Acceptance Criteria

1. WHEN the Login page is rendered THEN it SHALL use MUI Paper or Card component for the login container
2. WHEN login form fields are displayed THEN they SHALL use MUI TextField with proper input types (email, password)
3. WHEN the login button is rendered THEN it SHALL use MUI Button with loading states
4. WHEN authentication errors occur THEN they SHALL be displayed using MUI Alert component
5. WHEN the page is viewed on mobile THEN it SHALL be fully responsive and touch-friendly

### Requirement 7: Implement Consistent Spacing and Typography

**User Story:** As a user, I want consistent spacing and typography throughout the application, so that the interface feels cohesive and professional.

#### Acceptance Criteria

1. WHEN any page is rendered THEN spacing SHALL use MUI's spacing system (theme.spacing())
2. WHEN headings are displayed THEN they SHALL use MUI Typography variants (h1, h2, h3, h4, h5, h6)
3. WHEN body text is displayed THEN it SHALL use MUI Typography variants (body1, body2, caption, subtitle1, subtitle2)
4. WHEN margins and padding are applied THEN they SHALL use MUI's sx prop or styled components
5. IF custom spacing is needed THEN it SHALL be defined in the theme configuration

### Requirement 8: Replace Toast Notifications

**User Story:** As a user, I want notifications to use MUI's Snackbar component, so that feedback messages are consistent with the overall design system.

#### Acceptance Criteria

1. WHEN success messages are displayed THEN they SHALL use MUI Snackbar with Alert component (severity="success")
2. WHEN error messages are displayed THEN they SHALL use MUI Snackbar with Alert component (severity="error")
3. WHEN warning messages are displayed THEN they SHALL use MUI Snackbar with Alert component (severity="warning")
4. WHEN info messages are displayed THEN they SHALL use MUI Snackbar with Alert component (severity="info")
5. WHEN react-hot-toast is removed THEN all toast-related code SHALL be replaced with MUI Snackbar

### Requirement 9: Improve Mobile Responsiveness

**User Story:** As a mobile user, I want all pages to be fully responsive and touch-friendly, so that I can use the application effectively on my phone or tablet.

#### Acceptance Criteria

1. WHEN any page is viewed on mobile THEN all touch targets SHALL be at least 48x48 pixels (MUI default)
2. WHEN forms are displayed on mobile THEN input fields SHALL be properly sized and spaced for touch input
3. WHEN tables or data grids are displayed on mobile THEN they SHALL be scrollable or use responsive layouts
4. WHEN the sidebar is opened on mobile THEN it SHALL overlay content and be dismissible
5. WHEN buttons are displayed on mobile THEN they SHALL have adequate spacing and be easily tappable

### Requirement 10: Update Loading and Empty States

**User Story:** As a user, I want loading indicators and empty states to use MUI components, so that the application provides clear feedback during data fetching and when no data is available.

#### Acceptance Criteria

1. WHEN data is loading THEN the application SHALL display MUI CircularProgress or LinearProgress components
2. WHEN a page has no data THEN it SHALL display an empty state using MUI Typography and icons
3. WHEN a skeleton loader is needed THEN it SHALL use MUI Skeleton component
4. WHEN an error state occurs THEN it SHALL be displayed using MUI Alert component with appropriate severity
5. WHEN loading states are displayed THEN they SHALL be centered and properly sized
