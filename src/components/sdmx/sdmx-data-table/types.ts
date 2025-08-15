/**
 * Type definitions for SDMX Data Table component.
 * 
 * This module contains all TypeScript type definitions used throughout
 * the SDMX data table system. Types are organized by functional areas
 * and include comprehensive documentation for better developer experience
 * and maintainability.
 * 
 * The types follow a hierarchical structure:
 * - Core data types for table rows and cells
 * - Layout configuration types for pivot structure
 * - Filter types for data manipulation
 * - UI component types for interface elements
 * - Configuration types for component behavior
 */

// =====================================================
// CORE DATA TYPES
// =====================================================

/**
 * Represents a single row in the SDMX data table.
 * 
 * This is the fundamental data structure that represents each row
 * in the rendered table. It combines metadata for table functionality
 * with dynamic properties for dimension values and data cells.
 * 
 * **Structure:**
 * - `key`: Unique identifier for the row (required by Ant Design Table)
 * - `_isGroup`: Flag indicating if this is a group header row
 * - `_groupLines`: Text lines to display in group headers
 * - `[key: string]`: Dynamic properties for dimension values and data cells
 * 
 * **Usage:**
 * - Regular data rows contain dimension values and calculated values
 * - Group rows (`_isGroup: true`) span across columns to show grouping
 * - Each column dimension combination becomes a dynamic property
 */
export interface TableRow {
  /** Unique identifier for the table row (required by Ant Design) */
  key: string;
  
  /** Flag indicating whether this row is a group header */
  _isGroup?: boolean;
  
  /** Array of text lines to display in group headers */
  _groupLines?: string[];
  
  /** 
   * Dynamic properties for dimension values and data cells.
   * Property names correspond to dimension IDs or column keys.
   * Values can be dimension labels, calculated values, or other data.
   */
  [key: string]: unknown;
}

// =====================================================
// LAYOUT CONFIGURATION TYPES
// =====================================================

/**
 * Configuration for pivot table layout structure.
 * 
 * Defines how dimensions are arranged in the pivot table, controlling
 * which dimensions appear as row headers, column headers, and row sections.
 * This configuration drives the entire table structure and data organization.
 * 
 * **Dimension Placement:**
 * - `rowSections`: Create grouped sections within the table
 * - `rows`: Define the row header structure (left side of table)
 * - `columns`: Define the column header structure (top of table)
 * 
 * **Data Flow:**
 * - Row sections create separate groups with headers
 * - Row dimensions become fixed columns on the left
 * - Column dimensions create nested headers and value columns
 */
export interface PivotLayout {
  /** 
   * Dimension IDs for row sectioning.
   * Creates separate groups within the table, each with its own header.
   * Each unique combination of these dimensions creates a new section.
   */
  rowSections: string[];
  
  /** 
   * Dimension IDs for row headers.
   * These dimensions define the structure of rows and appear as
   * fixed columns on the left side of the table.
   */
  rows: string[];
  
  /** 
   * Dimension IDs for column headers.
   * These dimensions create the hierarchical column structure
   * at the top of the table and define value columns.
   */
  columns: string[];
}

// =====================================================
// FILTER TYPES
// =====================================================

/**
 * Configuration for dimension-based data filtering.
 * 
 * Allows filtering of data based on specific values within dimensions.
 * Each dimension can have an array of allowed values, or null/undefined
 * to include all values for that dimension.
 * 
 * **Filter Behavior:**
 * - `null` or `undefined`: Include all values for the dimension
 * - Empty array `[]`: Include all values for the dimension
 * - Non-empty array: Include only rows with matching values
 * 
 * **Performance:**
 * - Filters are applied early in the data processing pipeline
 * - Multiple filters are combined with AND logic
 * - Efficient filtering reduces downstream processing load
 */
export type DimFilters = Record<string, DimensionFilterValues>;

/**
 * Valid filter values for a single dimension.
 * Can be an array of values to include, or null/undefined for no filtering.
 */
export type DimensionFilterValues = (string | number)[] | null | undefined;

// =====================================================
// UI COMPONENT TYPES
// =====================================================

/**
 * Props for table control components.
 * Used by components that provide user interface controls
 * for table functionality like freezing, filtering, etc.
 */
export interface TableControlsProps {
  /** Whether the left area is currently frozen */
  frozenLeftArea: boolean;
  
  /** Callback to toggle the frozen state */
  onToggleFreeze: () => void;
  
  /** Total number of data rows for statistics display */
  totalRows: number;
  
  /** Total number of value columns for statistics display */
  totalValueColumns: number;
}

/**
 * Configuration for table styling and behavior.
 * Used to customize the appearance and functionality of the table.
 */
export interface TableStyleConfig {
  /** Whether to show borders around table cells */
  bordered?: boolean;
  
  /** Size variant for the table (small, middle, large) */
  size?: 'small' | 'middle' | 'large';
  
  /** Whether to enable sticky headers */
  sticky?: boolean;
  
  /** Custom CSS class names to apply */
  className?: string;
}

// =====================================================
// COLUMN CONFIGURATION TYPES
// =====================================================

/**
 * Configuration for resizable column functionality.
 * Extended from Ant Design's ResizableTitle component props.
 */
export interface ResizableColumnConfig {
  /** Current width of the column */
  width: number;
  
  /** Minimum allowed width for the column */
  minWidth?: number;
  
  /** Maximum allowed width for the column */
  maxWidth?: number;
  
  /** Whether the column can be resized */
  resizable?: boolean;
  
  /** Callback fired when column is resized */
  onResize?: (width: number) => void;
}

/**
 * Configuration for frozen column functionality.
 * Defines which columns should be frozen and how.
 */
export interface FrozenColumnConfig {
  /** Whether columns should be frozen to the left */
  frozen: boolean;
  
  /** CSS class to apply to frozen columns */
  frozenClass?: string;
  
  /** Z-index for frozen column positioning */
  zIndex?: number;
  
  /** Whether to show visual feedback for frozen state */
  showVisualFeedback?: boolean;
}

// =====================================================
// DATA PROCESSING TYPES
// =====================================================

/**
 * Result of pivot data transformation.
 * Contains all processed data needed for table rendering.
 */
export interface PivotDataResult {
  /** Transformed table data ready for rendering */
  data: TableRow[];
  
  /** Sorted array of unique column keys */
  uniqueColKeys: string[];
  
  /** Mapping from column keys to header information */
  headerPaths: Map<string, HeaderPathInfo>;
  
  /** Column definitions for row headers */
  leftCols: any[]; // TODO: Replace with proper Ant Design column type
  
  /** Dimension IDs used for rows */
  rowDims: string[];
  
  /** Dimension IDs used for columns */
  colDims: string[];
  
  /** Dimension IDs used for row sections */
  rowSectionDims: string[];
}

/**
 * Information about column header hierarchies.
 * Used for sorting and nested header generation.
 */
export interface HeaderPathInfo {
  /** Hierarchical labels for the column header */
  labels: (string | number | boolean)[];
  
  /** Numeric indices for proper sorting */
  indices: number[];
}

// =====================================================
// EVENT HANDLER TYPES
// =====================================================

/**
 * Event handler for column width changes.
 * Called when user resizes columns or programmatic changes occur.
 */
export type ColumnWidthChangeHandler = (
  columnKey: string,
  newWidth: number,
  previousWidth: number
) => void;

/**
 * Event handler for filter changes.
 * Called when dimension filters are modified.
 */
export type FilterChangeHandler = (
  dimensionId: string,
  filterValues: DimensionFilterValues
) => void;

/**
 * Event handler for layout changes.
 * Called when pivot layout configuration is modified.
 */
export type LayoutChangeHandler = (
  newLayout: PivotLayout,
  previousLayout: PivotLayout
) => void;

// =====================================================
// UTILITY TYPES
// =====================================================

/**
 * Makes all properties of T optional and allows additional properties.
 * Useful for configuration objects with many optional settings.
 */
export type PartialWithExtras<T> = Partial<T> & Record<string, unknown>;

/**
 * Extracts the type of array elements.
 * Useful for working with array properties in generic contexts.
 */
export type ArrayElement<T extends readonly unknown[]> = T extends readonly (infer U)[] ? U : never;

/**
 * Creates a union type of all property names that have values of type V.
 * Useful for type-safe property selection based on value types.
 */
export type KeysOfType<T, V> = {
  [K in keyof T]: T[K] extends V ? K : never;
}[keyof T];