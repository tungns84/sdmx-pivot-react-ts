import React, { useMemo } from 'react';
import { InfoCircleFilled } from '@ant-design/icons';
import type { TableColumnsType } from 'antd';
import type { ParsedSDMX, SdmxDimension } from '../../sdmx-data-parser/types';
import type { DimFilters, PivotLayout, TableRow } from '../types';
import type { ResizableTitleProps } from '../../ResizableTitle';
import { buildPrefixLabelChain, buildValueColumns } from '../columns/buildColumns';
import { DEFAULT_COLUMN_WIDTH, INFO_COLUMN_WIDTH, MIN_COLUMN_WIDTH } from '../constants';
import { usePivot } from './usePivot';

// =====================================================
// CONSTANTS
// =====================================================

/** CSS class name for row header columns */
const ROW_HEADER_CLASS = 'row-header-col';

/** CSS class name for frozen left area elements */
const FROZEN_LEFT_AREA_CLASS = 'frozen-left-area';

/** Data attributes for table cells */
const CELL_DATA_ATTRIBUTES = {
  PART: 'data-part',
  COL_KEY: 'data-col-key',
  ROW_KEY: 'data-row-key',
} as const;

/** Row group styling classes */
const ROW_GROUP_CLASSES = {
  BANNER: 'rowgroup-banner',
  BANNER_CONTENT: 'rowgroup-banner__content',
  LINE: 'rowgroup-line',
  DOT: 'rowgroup-dot',
} as const;

// =====================================================
// TYPES
// =====================================================

/** Configuration for table column generation */
interface TableColumnsConfig {
  /** Parsed SDMX data */
  data: ParsedSDMX;
  /** Current pivot layout configuration */
  layout: PivotLayout;
  /** Active dimension filters */
  filters: DimFilters;
  /** Current column widths mapping */
  colWidths: Record<string, number>;
  /** Whether the left area is frozen */
  frozenLeftArea: boolean;
  /** Function to update column widths */
  setColWidths: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}

/** Return type for the useTableColumns hook */
interface TableColumnsReturn {
  /** Final resizable columns ready for table rendering */
  resizableColumns: TableColumnsType<TableRow>;
  /** Total number of leaf columns in the table */
  totalLeaves: number;
}

// =====================================================
// CUSTOM HOOK
// =====================================================

/**
 * Custom hook for generating and processing table columns for SDMX data tables.
 * 
 * This hook encapsulates the complex column generation pipeline, including:
 * - Building value columns from dimension metadata
 * - Creating info columns with proper styling
 * - Composing left area columns with prefix headers
 * - Applying frozen column properties
 * - Adding resizable functionality with proper event handling
 * - Injecting group row rendering for row sections
 * - Calculating total leaf count for layout purposes
 * 
 * The hook processes columns through several transformation stages:
 * 1. **Value Columns**: Built from dimension metadata and unique keys
 * 2. **Info Column**: Added with frozen state awareness
 * 3. **Composition**: Combining left area, prefix, and value columns
 * 4. **Group Injection**: Adding row group rendering capabilities
 * 5. **Resizable Wrapper**: Adding column resize functionality
 * 
 * Each stage maintains proper type safety and handles edge cases like
 * empty titles, missing children arrays, and frozen column properties.
 * 
 * @param config - Configuration object with data, layout, and state
 * @returns Object containing processed columns and metadata
 * 
 * @example
 * ```typescript
 * const { resizableColumns, totalLeaves } = useTableColumns({
 *   data: parsedSDMXData,
 *   layout: pivotLayout,
 *   filters: dimensionFilters,
 *   colWidths: currentWidths,
 *   frozenLeftArea: true,
 *   setColWidths: setWidthsCallback
 * });
 * ```
 */
export function useTableColumns(config: TableColumnsConfig): TableColumnsReturn {
  const {
    data,
    layout,
    filters,
    colWidths,
    frozenLeftArea,
    setColWidths,
  } = config;
  
  // =====================================================
  // DATA PROCESSING
  // =====================================================
  
  /** Pivot data processing using the existing usePivot hook */
  const pivot = usePivot({ parsed: data, layout, dimFilters: filters });
  
  // =====================================================
  // DATA VALIDATION
  // =====================================================
  
  /** Return empty structure if no valid data is available */
  if (!pivot.data || pivot.data.length === 0 || !pivot.leftCols || !pivot.uniqueColKeys) {
    return {
      resizableColumns: [],
      totalLeaves: 0,
    };
  }
  
  // =====================================================
  // VALUE COLUMNS GENERATION
  // =====================================================
  
  /** 
   * Generate value columns from dimension metadata.
   * These represent the actual data columns that will contain SDMX values.
   */
  const valueColumns = useMemo<TableColumnsType<TableRow>>(() => {
    const colDimsMeta = layout.columns
      .map((id) => data.dimById[id])
      .filter(Boolean) as SdmxDimension[];
      
    return buildValueColumns({
      colDimsMeta,
      uniqueKeys: pivot.uniqueColKeys,
      headerPaths: pivot.headerPaths,
    });
  }, [layout.columns, data.dimById, pivot.uniqueColKeys, pivot.headerPaths]);
  
  // =====================================================
  // INFO COLUMN GENERATION
  // =====================================================
  
  /**
   * Generate the info column that displays metadata icons.
   * This column is always present and provides additional context for data rows.
   */
  const infoColumn = useMemo<TableColumnsType<TableRow>[number]>(() => ({
    title: <div data-part="info-col">ℹ️</div>,
    dataIndex: "__info__",
    key: "__info__",
    fixed: frozenLeftArea ? "left" : undefined,
    width: INFO_COLUMN_WIDTH,
    align: "center" as const,
    className: buildInfoColumnClassName(frozenLeftArea),
    render: (_val: unknown, rec: TableRow) => 
      rec?._isGroup ? null : <InfoCircleFilled style={{ color: "#1677ff" }} />,
  }), [frozenLeftArea]);
  
  // =====================================================
  // COLUMN COMPOSITION
  // =====================================================
  
  /**
   * Compose the final column structure by combining left area, prefix, and value columns.
   * The left area includes row headers and info column, with optional prefix labels.
   */
  const composedColumns = useMemo<TableColumnsType<TableRow>>(() => {
    const colDimsMeta = layout.columns
      .map((id) => data.dimById[id])
      .filter(Boolean) as SdmxDimension[];
    
    // Apply frozen styling to row headers
    const processedLeftCols = applyFrozenStyling(
      pivot.leftCols as TableColumnsType<TableRow>, 
      frozenLeftArea
    );
    
    // Create the left cluster with row headers and info column
    const leftCluster = [...processedLeftCols, infoColumn];
    
    // Build prefix label chain if column dimensions exist
    const prefixChain = buildPrefixLabelChain({
      colDimsMeta,
      leftCluster,
      frozenLeftArea,
    });
    
    // Combine prefix (if exists) with value columns
    return prefixChain 
      ? [prefixChain, ...valueColumns]
      : [...leftCluster, ...valueColumns];
  }, [layout.columns, data.dimById, pivot.leftCols, infoColumn, valueColumns, frozenLeftArea]);
  
  // =====================================================
  // METADATA CALCULATION
  // =====================================================
  
  /** Calculate total number of leaf columns for layout purposes */
  const totalLeaves = useMemo(() => countLeafColumns(composedColumns), [composedColumns]);
  
  // =====================================================
  // GROUP ROW INJECTION
  // =====================================================
  
  /**
   * Inject group row rendering capabilities into columns.
   * This allows row section groupings to be displayed with proper spanning.
   */
  const columnsWithGroups = useMemo(() => 
    injectGroupRowRender(composedColumns, { i: 0 }, totalLeaves), 
    [composedColumns, totalLeaves]
  );
  
  // =====================================================
  // RESIZABLE WRAPPER
  // =====================================================
  
  /**
   * Add resizable functionality to all leaf columns.
   * This enables users to drag column borders to adjust widths.
   */
  const resizableColumns = useMemo(() => 
    addResizableFunctionality(columnsWithGroups, colWidths, setColWidths),
    [columnsWithGroups, colWidths, setColWidths]
  );
  
  return {
    resizableColumns,
    totalLeaves,
  };
}

// =====================================================
// PRIVATE HELPER FUNCTIONS
// =====================================================

/**
 * Builds the CSS class name for the info column based on frozen state.
 */
function buildInfoColumnClassName(frozenLeftArea: boolean): string {
  const baseClass = ROW_HEADER_CLASS;
  const frozenClass = frozenLeftArea ? FROZEN_LEFT_AREA_CLASS : '';
  
  return `${baseClass} ${frozenClass}`.trim();
}

/**
 * Applies frozen styling properties to a collection of columns.
 * 
 * When the left area is frozen, columns need specific CSS classes and
 * positioning properties to work with the sticky positioning system.
 */
function applyFrozenStyling(
  columns: TableColumnsType<TableRow>, 
  frozenLeftArea: boolean
): TableColumnsType<TableRow> {
  return columns.map((col) => ({
    ...col,
    fixed: frozenLeftArea ? ("left" as const) : undefined,
    className: frozenLeftArea 
      ? `${col.className || ""} ${FROZEN_LEFT_AREA_CLASS}`.trim()
      : col.className,
  }));
}

/**
 * Recursively counts the number of leaf columns in a column tree.
 * 
 * Leaf columns are the final columns that actually render data,
 * as opposed to group headers that just provide structure.
 */
function countLeafColumns(columns: TableColumnsType<TableRow>): number {
  if (!Array.isArray(columns)) {
    return 1;
  }
  
  return columns.reduce((acc, column) => {
    const children = (column as any).children;
    if (children) {
      const childArray = Array.isArray(children) ? children : [children];
      return acc + countLeafColumns(childArray as TableColumnsType<TableRow>);
    }
    return acc + 1;
  }, 0);
}

/**
 * Injects group row rendering functionality into columns.
 * 
 * This transformation allows row sections to display with proper colspan
 * spanning across all columns, while maintaining individual column
 * functionality for non-group rows.
 */
function injectGroupRowRender(
  columns: TableColumnsType<TableRow>,
  leafCounter: { i: number },
  totalLeavesArg: number
): TableColumnsType<TableRow> {
  return columns.map((column) => {
    const children = (column as any).children;
    
    if (children) {
      // Process nested columns recursively
      const childArray = Array.isArray(children) ? children : [children];
      return {
        ...column,
        children: injectGroupRowRender(childArray as TableColumnsType<TableRow>, leafCounter, totalLeavesArg)
      } as never;
    }
    
    // Process leaf column
    return processLeafColumnForGroups(column, leafCounter, totalLeavesArg);
  });
}

/**
 * Processes a single leaf column to add group row rendering capabilities.
 * 
 * This function implements the modern Ant Design pattern using onCell for
 * cell properties instead of the deprecated render return object pattern.
 * 
 * For group rows:
 * - First column: spans all columns and displays group banner content
 * - Subsequent columns: have colSpan=0 to be hidden, render null content
 * 
 * For normal rows:
 * - Standard cell rendering with proper data attributes
 * 
 * @param column - The column to process
 * @param leafCounter - Counter tracking current leaf index
 * @param totalLeavesArg - Total number of leaf columns for colSpan calculation
 * @returns Processed column with group row capabilities
 */
function processLeafColumnForGroups(
  column: TableColumnsType<TableRow>[number],
  leafCounter: { i: number },
  totalLeavesArg: number
): TableColumnsType<TableRow>[number] {
  const originalRender = column.render as ((value: unknown, record: TableRow, rowIndex: number) => React.ReactNode) | undefined;
  const originalOnCell = column.onCell as ((record: TableRow, rowIndex?: number) => Record<string, unknown>) | undefined;
  const thisLeafIndex = leafCounter.i;
  leafCounter.i += 1;
  
  return {
    ...column,
    onCell: (record: TableRow, rowIndex?: number) => {
      const baseProps = {
        [CELL_DATA_ATTRIBUTES.PART]: "cell",
        [CELL_DATA_ATTRIBUTES.COL_KEY]: String((column as any).dataIndex),
        [CELL_DATA_ATTRIBUTES.ROW_KEY]: record.key,
      };
      
      // Apply original onCell props if they exist
      const originalProps = originalOnCell ? originalOnCell(record, rowIndex) : {};
      
      // Handle group rows with proper colSpan
      if (record?._isGroup) {
        if (thisLeafIndex === 0) {
          // First column spans all columns for group banner
          return {
            ...originalProps,
            ...baseProps,
            colSpan: totalLeavesArg,
            className: `${originalProps.className || ''} ${ROW_GROUP_CLASSES.BANNER}`.trim(),
          };
        } else {
          // Subsequent columns have colSpan: 0 to be hidden
          return {
            ...originalProps,
            ...baseProps,
            colSpan: 0,
          };
        }
      }
      
      // Normal data rows
      return {
        ...originalProps,
        ...baseProps,
      };
    },
    render: (value: unknown, record: TableRow, rowIndex: number) => {
      if (record?._isGroup) {
        return thisLeafIndex === 0
          ? createGroupRowBannerContent(record)
          : null; // Empty content for hidden columns
      }
      
      return originalRender ? originalRender(value, record, rowIndex) : (value as React.ReactNode);
    },
  } as never;
}

/**
 * Creates the content for group row banner display.
 * 
 * This function only returns the JSX content that will be displayed
 * in the group row. The cell properties (colSpan, className) are now
 * handled by the onCell function to comply with modern Ant Design patterns.
 * 
 * @param record - Table row record containing group information
 * @returns React element with group display content
 */
function createGroupRowBannerContent(record: TableRow): React.ReactNode {
  return (
    <div className={ROW_GROUP_CLASSES.BANNER_CONTENT}>
      {(record._groupLines || []).map((text, index) => (
        <div key={index} className={ROW_GROUP_CLASSES.LINE}>
          <span className={ROW_GROUP_CLASSES.DOT}>•</span>
          <span>{text}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Adds resizable functionality to all leaf columns in the column tree.
 * 
 * This transformation wraps each data column with resize handles and
 * event handlers, allowing users to adjust column widths dynamically.
 * The function preserves all existing column properties, especially
 * frozen column properties that are critical for the freeze functionality.
 */
function addResizableFunctionality(
  columns: TableColumnsType<TableRow>,
  colWidths: Record<string, number>,
  setColWidths: React.Dispatch<React.SetStateAction<Record<string, number>>>
): TableColumnsType<TableRow> {
  const result: TableColumnsType<TableRow> = [];
  
  for (const column of columns) {
    const children = (column as any).children;
    
    if (children) {
      // Process nested columns recursively
      const childArray = Array.isArray(children) ? children : [children];
      result.push({
        ...column,
        children: addResizableFunctionality(childArray, colWidths, setColWidths)
      } as never);
      continue;
    }
    
    // Skip columns with empty or missing titles
    if (hasEmptyTitle(column)) {
      continue;
    }
    
    // Process leaf column
    const processedColumn = processLeafColumnForResize(column, colWidths, setColWidths);
    result.push(processedColumn);
  }
  
  return result;
}

/**
 * Checks if a column has an empty or missing title.
 * 
 * Columns without proper titles should be skipped during processing
 * to prevent rendering issues in the table.
 */
function hasEmptyTitle(column: TableColumnsType<TableRow>[number]): boolean {
  if (!column.title) return true;
  
  if (React.isValidElement(column.title)) {
    const children = column.title.props.children;
    return children === '' || children === null || children === undefined;
  }
  
  return false;
}

/**
 * Processes a single leaf column to add resize functionality.
 * 
 * This function wraps the column with resize handles and event handlers
 * while preserving all existing properties, especially frozen column
 * properties that are essential for the freeze feature.
 */
function processLeafColumnForResize(
  column: TableColumnsType<TableRow>[number],
  colWidths: Record<string, number>,
  setColWidths: React.Dispatch<React.SetStateAction<Record<string, number>>>
): TableColumnsType<TableRow>[number] {
  const dataIndex = String((column as any).dataIndex);
  const currentWidth = colWidths[dataIndex] ?? 
    (column as { width?: number }).width ?? 
    DEFAULT_COLUMN_WIDTH;
    
  const prevOnHeaderCell = column.onHeaderCell as 
    ((...args: unknown[]) => Record<string, unknown>) | undefined;
  const headerRowSpan = (column as unknown as { __headerRowSpan?: number }).__headerRowSpan;
  
  return {
    ...column,
    width: currentWidth,
    // CRITICAL: Preserve frozen column properties
    fixed: column.fixed,
    className: column.className,
    onHeaderCell: (...args: unknown[]) => {
      const prevProps = typeof prevOnHeaderCell === "function" 
        ? prevOnHeaderCell(...(args as []))
        : {};
      const finalRowSpan = headerRowSpan ?? 
        (prevProps as { rowSpan?: number }).rowSpan ?? 
        1;
      
      return {
        ...prevProps,
        width: currentWidth,
        rowSpan: finalRowSpan,
        onResize: (_e: unknown, { size }: { size: { width: number } }) => {
          setColWidths((widths) => ({
            ...widths,
            [dataIndex]: Math.max(MIN_COLUMN_WIDTH, size.width)
          }));
        },
      } as ResizableTitleProps;
    },
  } as never;
}
