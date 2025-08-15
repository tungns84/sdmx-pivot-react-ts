// =====================================================
// FROZEN AREA STYLING CONSTANTS AND UTILITIES
// =====================================================

/**
 * This module contains all styling-related constants and utilities
 * for the frozen left area functionality in SDMX data tables.
 * 
 * The frozen area styling system uses CSS-in-JS injection to override
 * Ant Design's default table styles and provide visual feedback for
 * frozen columns. The styling is applied conditionally based on the
 * frozen state and uses high-specificity selectors to ensure proper
 * override of inline styles.
 */

// =====================================================
// COLOR CONSTANTS
// =====================================================

/** Primary green color for frozen area borders and accents */
export const FROZEN_COLORS = {
  /** Primary green used for borders and icons */
  PRIMARY: '#52c41a',
  /** Light green background for frozen cells */
  BACKGROUND: '#f6ffed',
  /** Hover state background for frozen cells */
  HOVER: '#f0f9e8',
} as const;

// =====================================================
// CSS CLASS NAMES
// =====================================================

/** CSS class names used throughout the frozen area system */
export const CSS_CLASSES = {
  /** Applied to table container when frozen mode is active */
  FROZEN_CONTAINER: 'has-frozen-left-area',
  /** Applied to individual frozen cells and columns */
  FROZEN_CELL: 'frozen-left-area',
  /** Main table component class */
  SDMX_TABLE: 'sdmx-table',
} as const;

// =====================================================
// STYLING FUNCTIONS
// =====================================================

/**
 * Generates the complete CSS string for frozen left area styling.
 * 
 * This function creates all the necessary CSS rules to style frozen
 * columns with proper borders, backgrounds, and hover effects.
 * The CSS uses high-specificity selectors to override Ant Design's
 * default styles.
 * 
 * Key features:
 * - High specificity selectors to override inline styles
 * - Consistent green theming for visual feedback
 * - Proper hover states for interactivity
 * - Support for both header and body cells
 * - Special handling for colgroup prefix headers
 * 
 * @returns Complete CSS string ready for injection
 */
export function generateFrozenAreaStyles(): string {
  return `
    /* ===== FROZEN LEFT AREA HEADER STYLES ===== */
    
    /* Standard fixed left cells in headers */
    .${CSS_CLASSES.FROZEN_CONTAINER} .ant-table-thead > tr > th.ant-table-cell-fix-left {
      border: 2px solid ${FROZEN_COLORS.PRIMARY} !important;
      background-color: ${FROZEN_COLORS.BACKGROUND} !important;
    }
    
    /* Explicitly marked frozen cells in headers */
    .${CSS_CLASSES.FROZEN_CONTAINER} th.${CSS_CLASSES.FROZEN_CELL},
    .${CSS_CLASSES.FROZEN_CONTAINER} th.ant-table-cell.${CSS_CLASSES.FROZEN_CELL},
    .${CSS_CLASSES.FROZEN_CONTAINER} .ant-table-thead > tr > th.${CSS_CLASSES.FROZEN_CELL} {
      border: 2px solid ${FROZEN_COLORS.PRIMARY} !important;
      background-color: ${FROZEN_COLORS.BACKGROUND} !important;
    }
    
    /* ===== FROZEN LEFT AREA BODY STYLES ===== */
    
    /* Standard fixed left cells in body */
    .${CSS_CLASSES.FROZEN_CONTAINER} .ant-table-tbody > tr > td.ant-table-cell-fix-left {
      border: 2px solid ${FROZEN_COLORS.PRIMARY} !important;
      background-color: ${FROZEN_COLORS.BACKGROUND} !important;
    }
    
    /* Explicitly marked frozen cells in body */
    .${CSS_CLASSES.FROZEN_CONTAINER} td.${CSS_CLASSES.FROZEN_CELL},
    .${CSS_CLASSES.FROZEN_CONTAINER} td.ant-table-cell.${CSS_CLASSES.FROZEN_CELL},
    .${CSS_CLASSES.FROZEN_CONTAINER} .ant-table-tbody > tr > td.${CSS_CLASSES.FROZEN_CELL} {
      border: 2px solid ${FROZEN_COLORS.PRIMARY} !important;
      background-color: ${FROZEN_COLORS.BACKGROUND} !important;
    }
    
    /* ===== SHADOW AND BORDER EFFECTS ===== */
    
    /* Shadow for the last frozen column to indicate boundary */
    .${CSS_CLASSES.FROZEN_CONTAINER} .ant-table-thead > tr > th.ant-table-cell-fix-left-last {
      box-shadow: 1px 0 0 0 ${FROZEN_COLORS.PRIMARY} !important;
    }
    
    .${CSS_CLASSES.FROZEN_CONTAINER} .ant-table-tbody > tr > td.ant-table-cell-fix-left-last {
      box-shadow: 1px 0 0 0 ${FROZEN_COLORS.PRIMARY} !important;
    }
    
    /* ===== HOVER EFFECTS ===== */
    
    /* Enhanced hover feedback for frozen cells */
    .${CSS_CLASSES.FROZEN_CONTAINER} .ant-table-tbody > tr:hover > td.ant-table-cell-fix-left,
    .${CSS_CLASSES.FROZEN_CONTAINER} .ant-table-tbody > tr:hover > td.${CSS_CLASSES.FROZEN_CELL} {
      background-color: ${FROZEN_COLORS.HOVER} !important;
    }
    
    /* ===== SPECIAL CASES ===== */
    
    /* Colgroup prefix headers - special handling for column dimension labels */
    .${CSS_CLASSES.FROZEN_CONTAINER} th[scope="colgroup"] {
      border: 2px solid ${FROZEN_COLORS.PRIMARY} !important;
      background-color: ${FROZEN_COLORS.BACKGROUND} !important;
    }
  `;
}

/**
 * Generates CSS for global table improvements.
 * 
 * This includes fixes for various table rendering issues that are not
 * specific to the frozen area functionality but improve the overall
 * table experience.
 * 
 * @returns CSS string for global table improvements
 */
export function generateGlobalTableStyles(): string {
  return `
    /* Hide unnecessary scrollbar compensation cell that Ant Design creates */
    .${CSS_CLASSES.SDMX_TABLE} .ant-table-cell-scrollbar {
      display: none !important;
    }
  `;
}

/**
 * Builds the complete CSS class name for the table container.
 * 
 * This function conditionally includes the frozen area class based on
 * the current frozen state, ensuring proper styling is applied.
 * 
 * @param isFrozen - Whether the left area is currently frozen
 * @returns Complete CSS class string for the table container
 */
export function buildTableContainerClassName(isFrozen: boolean): string {
  const baseClass = 'table-container';
  const frozenClass = isFrozen ? CSS_CLASSES.FROZEN_CONTAINER : '';
  
  return `${baseClass} ${frozenClass}`.trim();
}

/**
 * Configuration object for scroll settings based on frozen state.
 * 
 * When the left area is frozen, the table requires specific scroll
 * configuration to handle the horizontal scrolling properly while
 * maintaining the sticky positioning of frozen columns.
 */
export const SCROLL_CONFIG = {
  /** Scroll configuration when left area is frozen */
  FROZEN: {
    x: 'max-content' as const,
  },
  /** Default scroll configuration */
  DEFAULT: {
    x: 'max-content' as const,
  },
} as const;

/**
 * Generates the appropriate scroll configuration based on frozen state.
 * 
 * @param isFrozen - Whether the left area is currently frozen
 * @param tableScrollY - Vertical scroll height for the table
 * @returns Scroll configuration object for Ant Design Table
 */
export function getScrollConfig(isFrozen: boolean, tableScrollY: number) {
  const baseConfig = isFrozen ? SCROLL_CONFIG.FROZEN : SCROLL_CONFIG.DEFAULT;
  
  return {
    ...baseConfig,
    y: tableScrollY,
  };
}
