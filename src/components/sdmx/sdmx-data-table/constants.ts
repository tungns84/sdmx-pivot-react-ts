/**
 * Constants for SDMX Data Table component.
 * 
 * This module contains all constant values used throughout the SDMX data table
 * system. Constants are organized by functional areas and include comprehensive
 * documentation explaining their purpose and usage.
 * 
 * Using constants instead of magic numbers/strings provides:
 * - Better maintainability and consistency
 * - Single source of truth for configuration values
 * - Type safety and IDE autocomplete support
 * - Easier testing and debugging
 * - Clear documentation of system behavior
 */

// =====================================================
// TABLE DIMENSIONS AND SIZING
// =====================================================

/**
 * Default width for data value columns in pixels.
 * 
 * This width provides a good balance between content visibility
 * and screen space utilization. Value columns typically contain
 * numeric data that doesn't require excessive width.
 * 
 * Used by: Column generation, resizable functionality
 */
export const DEFAULT_COLUMN_WIDTH = 120;

/**
 * Width for the info column that displays metadata icons.
 * 
 * The info column is narrow since it only contains small icons
 * that provide additional context for data rows. This width
 * ensures the icon is visible while minimizing space usage.
 * 
 * Used by: Info column creation, table layout calculations
 */
export const INFO_COLUMN_WIDTH = 44;

/**
 * Minimum allowed width for resizable columns in pixels.
 * 
 * Prevents columns from becoming too narrow to be useful.
 * This minimum ensures that column content remains readable
 * and resize handles remain accessible.
 * 
 * Used by: Column resize functionality, width validation
 */
export const MIN_COLUMN_WIDTH = 80;

/**
 * Default width for row header columns in pixels.
 * 
 * Row headers typically contain dimension labels that can be
 * longer than numeric values. This width accommodates most
 * common dimension label lengths while maintaining readability.
 * 
 * Used by: Row header column creation, left area calculations
 */
export const ROW_HEADER_WIDTH = 220;

// =====================================================
// SCROLL AND VIEWPORT SETTINGS
// =====================================================

/**
 * Vertical scroll height for the table body in pixels.
 * 
 * Controls the maximum height of the table before vertical
 * scrolling is enabled. This value balances content visibility
 * with page layout considerations.
 * 
 * Used by: Table scroll configuration, viewport calculations
 */
export const TABLE_SCROLL_Y = 520;

/**
 * Horizontal scroll configuration value for maximum content width.
 * 
 * Allows the table to expand horizontally to accommodate all columns
 * while enabling horizontal scrolling when content exceeds viewport width.
 * 
 * Used by: Table scroll configuration, responsive behavior
 */
export const TABLE_SCROLL_X = 'max-content' as const;

// =====================================================
// DATA PROCESSING CONSTANTS
// =====================================================

/**
 * Separator string used to join dimension values into unique row/column keys.
 * 
 * This separator is used to create unique identifiers by combining
 * multiple dimension values. The `||` pattern is chosen because:
 * - It's unlikely to appear in actual dimension values
 * - It's visually distinct and easy to identify in debugging
 * - It's safe for use in HTML attributes and CSS selectors
 * 
 * Used by: Key generation, data transformation, pivot processing
 */
export const ROW_KEY_SEPARATOR = '||';

/**
 * Maximum number of items to display per page in table pagination.
 * 
 * Controls the default pagination size to balance performance
 * with user experience. Large datasets are split into manageable
 * chunks to maintain responsive rendering.
 * 
 * Used by: Pagination configuration, performance optimization
 */
export const DEFAULT_PAGE_SIZE = 100;

/**
 * Available page size options for user selection.
 * 
 * Provides users with flexibility to adjust how much data
 * they see per page based on their needs and screen size.
 * 
 * Used by: Pagination component, user preferences
 */
export const PAGE_SIZE_OPTIONS = ['50', '100', '200', '500'] as const;

// =====================================================
// UI LAYOUT AND STYLING
// =====================================================

/**
 * Maximum height for drag-and-drop zones with two rows of items.
 * 
 * Ensures that drop zones don't become too tall when they contain
 * multiple rows of dimension chips or other UI elements.
 * 
 * Used by: DnD zone components, layout calculations
 */
export const ZONE_TWO_ROWS_MAX_HEIGHT = 76;

/**
 * Gap size between UI elements in pixels.
 * 
 * Standard spacing value used throughout the component for
 * consistent visual rhythm and alignment.
 * 
 * Used by: CSS flexbox gaps, margin/padding calculations
 */
export const UI_ELEMENT_GAP = {
  /** Small gap for closely related items */
  SMALL: 4,
  /** Medium gap for standard spacing */
  MEDIUM: 8,
  /** Large gap for section separation */
  LARGE: 12,
  /** Extra large gap for major sections */
  XLARGE: 16,
} as const;

/**
 * Border radius values for consistent rounded corners.
 * 
 * Provides a cohesive design language across all UI elements
 * in the data table component.
 * 
 * Used by: CSS styling, component borders
 */
export const BORDER_RADIUS = {
  /** Small radius for subtle rounding */
  SMALL: 4,
  /** Medium radius for standard elements */
  MEDIUM: 6,
  /** Large radius for prominent elements */
  LARGE: 8,
} as const;

// =====================================================
// ANIMATION AND INTERACTION
// =====================================================

/**
 * Transition duration values for smooth animations.
 * 
 * Consistent timing values help create a polished user experience
 * with predictable animation behavior.
 * 
 * Used by: CSS transitions, JavaScript animations
 */
export const TRANSITION_DURATION = {
  /** Fast transitions for immediate feedback */
  FAST: '150ms',
  /** Standard transitions for most interactions */
  STANDARD: '250ms',
  /** Slow transitions for complex changes */
  SLOW: '350ms',
} as const;

/**
 * Debounce delay values for input handling.
 * 
 * Prevents excessive function calls during rapid user interactions
 * while maintaining responsive feel.
 * 
 * Used by: Search inputs, resize handlers, scroll listeners
 */
export const DEBOUNCE_DELAY = {
  /** Short delay for frequent updates */
  SHORT: 100,
  /** Standard delay for most interactions */
  STANDARD: 300,
  /** Long delay for expensive operations */
  LONG: 500,
} as const;

// =====================================================
// ACCESSIBILITY CONSTANTS
// =====================================================

/**
 * ARIA labels and roles for screen reader support.
 * 
 * Provides consistent accessibility labels throughout the component
 * to ensure proper screen reader navigation and understanding.
 * 
 * Used by: ARIA attributes, accessibility enhancements
 */
export const ACCESSIBILITY_LABELS = {
  /** Label for the main data table */
  DATA_TABLE: 'SDMX statistical data table',
  /** Label for freeze toggle button */
  FREEZE_TOGGLE: 'Toggle freeze left area',
  /** Label for column resize handle */
  RESIZE_HANDLE: 'Resize column',
  /** Label for filter controls */
  FILTER_CONTROL: 'Filter dimension values',
  /** Label for pagination controls */
  PAGINATION_CONTROL: 'Navigate table pages',
} as const;

/**
 * Keyboard shortcuts for table navigation.
 * 
 * Defines standard keyboard interactions for accessibility
 * and power user efficiency.
 * 
 * Used by: Keyboard event handlers, accessibility features
 */
export const KEYBOARD_SHORTCUTS = {
  /** Toggle freeze functionality */
  TOGGLE_FREEZE: 'f',
  /** Focus next column */
  NEXT_COLUMN: 'ArrowRight',
  /** Focus previous column */
  PREVIOUS_COLUMN: 'ArrowLeft',
  /** Focus next row */
  NEXT_ROW: 'ArrowDown',
  /** Focus previous row */
  PREVIOUS_ROW: 'ArrowUp',
} as const;

// =====================================================
// DEVELOPMENT AND DEBUGGING
// =====================================================

/**
 * Debug mode configuration.
 * 
 * Controls visibility of debug information and development
 * tools within the component.
 * 
 * Used by: Debug panels, logging, development utilities
 */
export const DEBUG_CONFIG = {
  /** Whether debug panel is visible by default */
  SHOW_DEBUG_PANEL: false,
  /** Whether to log performance metrics */
  LOG_PERFORMANCE: false,
  /** Whether to validate data integrity */
  VALIDATE_DATA: false,
} as const;

/**
 * Console log prefixes for organized debugging output.
 * 
 * Helps identify and categorize log messages during development
 * and troubleshooting.
 * 
 * Used by: Console logging, error reporting
 */
export const LOG_PREFIXES = {
  /** General information messages */
  INFO: '📊 SDMX Table:',
  /** Warning messages */
  WARN: '⚠️ SDMX Table:',
  /** Error messages */
  ERROR: '❌ SDMX Table:',
  /** Performance-related messages */
  PERF: '⚡ SDMX Table:',
} as const;