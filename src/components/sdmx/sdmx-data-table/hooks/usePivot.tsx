import React, { useMemo } from 'react';
import type { TableColumnsType } from 'antd';
import type { ParsedSDMX, Primitive, SdmxValue } from '../../sdmx-data-parser/types';
import type { DimFilters, PivotLayout, TableRow } from '../types';
import { idOf } from '../../sdmx-data-parser/utils';
import { ROW_KEY_SEPARATOR } from '../constants';

// =====================================================
// CONSTANTS
// =====================================================

/** Default width for row header columns */
const DEFAULT_ROW_HEADER_WIDTH = 220;

/** CSS positioning value for fixed columns */
const FIXED_COLUMN_POSITION = 'left' as const;

/** CSS class name for row header columns */
const ROW_HEADER_CLASS = 'row-header-col';

// =====================================================
// TYPES
// =====================================================

/** Parameters for the usePivot hook */
interface PivotParams {
  /** Parsed SDMX data to transform */
  parsed: ParsedSDMX;
  /** Current pivot layout configuration */
  layout: PivotLayout;
  /** Active dimension filters */
  dimFilters: DimFilters;
}

/** Return type for the usePivot hook */
interface PivotResult {
  /** Transformed table data ready for rendering */
  data: TableRow[];
  /** Sorted array of unique column keys */
  uniqueColKeys: string[];
  /** Mapping from column keys to their label hierarchies */
  headerPaths: Map<string, { labels: (string | Primitive)[]; indices: number[] }>;
  /** Column definitions for row headers */
  leftCols: TableColumnsType<TableRow>;
  /** Array of row dimension IDs */
  rowDims: string[];
  /** Array of column dimension IDs */
  colDims: string[];
  /** Array of row section dimension IDs */
  rowSectionDims: string[];
}

/** Configuration for row section value extraction */
interface RowSectionConfig {
  /** Dimension ID */
  dimId: string;
  /** Array of selected values for this dimension */
  ids: (string | number)[];
}

/** Header path information for column sorting */
interface HeaderPath {
  /** Hierarchical labels for the column */
  labels: (string | Primitive)[];
  /** Numeric indices for sorting purposes */
  indices: number[];
}

// =====================================================
// MAIN HOOK
// =====================================================

/**
 * Custom hook for transforming SDMX data into pivot table structure.
 * 
 * This hook is responsible for the complex data transformation process that
 * converts flat SDMX statistical data into a hierarchical pivot table format
 * suitable for display in the data table component. The transformation involves
 * several key stages:
 * 
 * **Data Processing Pipeline:**
 * 1. **Filtering**: Apply dimension filters to raw data
 * 2. **Column Key Generation**: Create unique identifiers for value columns
 * 3. **Header Path Mapping**: Build hierarchical label structures
 * 4. **Column Sorting**: Sort columns based on dimension value indices
 * 5. **Row Header Creation**: Generate row header column definitions
 * 6. **Row Grouping**: Process row sections into grouped data
 * 7. **Data Aggregation**: Combine related data points into table rows
 * 
 * **Key Features:**
 * - Handles multi-dimensional data with proper hierarchy preservation
 * - Supports dynamic filtering and layout changes
 * - Generates sortable column keys based on dimension metadata
 * - Creates proper table row and column structures for Ant Design Table
 * - Handles row sectioning with group headers
 * - Optimized with memoization for performance
 * 
 * **Performance Considerations:**
 * - Uses useMemo to prevent unnecessary recalculations
 * - Efficient column key sorting algorithm
 * - Minimal object creation in hot paths
 * - Proper dependency tracking for React optimization
 * 
 * @param params - Configuration object with data, layout, and filters
 * @returns Transformed pivot data ready for table rendering
 * 
 * @example
 * ```typescript
 * const pivotResult = usePivot({
 *   parsed: sdmxData,
 *   layout: { rows: ['region'], columns: ['time'], rowSections: ['indicator'] },
 *   dimFilters: { region: ['US', 'CA'] }
 * });
 * 
 * // Use pivotResult.data for table dataSource
 * // Use pivotResult.leftCols for row headers
 * // Use pivotResult.uniqueColKeys for value columns
 * ```
 */
export function usePivot(params: PivotParams): PivotResult {
  const { parsed, layout, dimFilters } = params;
  
  // Validate parsed data to prevent runtime errors
  if (!parsed || !parsed.rows || !parsed.dimById || !parsed.dimValueIndex) {
    console.warn('⚠️ SDMX Table: Invalid or missing parsed data provided to usePivot');
    
    // Return empty result structure to prevent crashes
    return {
      data: [],
      uniqueColKeys: [],
      headerPaths: new Map(),
      leftCols: [],
      rowDims: [...layout.rows],
      colDims: [...layout.columns],
      rowSectionDims: [...layout.rowSections],
    };
  }
  
  const { rows, dimById, dimValueIndex } = parsed;
  
  return useMemo(() => {
    // =====================================================
    // DIMENSION EXTRACTION
    // =====================================================
    
    const rowDims = [...layout.rows];
    const colDims = [...layout.columns];
    const rowSectionDims = [...layout.rowSections];

    // =====================================================
    // DATA FILTERING
    // =====================================================
    
    const globallyFiltered = applyDimensionFilters(rows, dimFilters);
    
    // =====================================================
    // COLUMN KEY GENERATION AND HEADER PATHS
    // =====================================================
    
    const { uniqueColKeys, headerPaths } = generateColumnKeysAndPaths(
      globallyFiltered,
      colDims,
      dimValueIndex
    );
    
    // =====================================================
    // ROW HEADER COLUMNS
    // =====================================================
    
    const leftCols = createRowHeaderColumns(rowDims, parsed.dimById);
    
    // =====================================================
    // ROW GROUPING AND DATA TRANSFORMATION
    // =====================================================
    
    const data = transformDataWithRowGroups(
      globallyFiltered,
      rowSectionDims,
      rowDims,
      colDims,
      dimFilters,
      dimById
    );
    
    return {
      data,
      uniqueColKeys,
      headerPaths,
      leftCols,
      rowDims,
      colDims,
      rowSectionDims,
    };
  }, [rows, layout, dimFilters, parsed]);
}

// =====================================================
// DATA FILTERING FUNCTIONS
// =====================================================

/**
 * Applies dimension filters to the raw data rows.
 * 
 * Filters out rows that don't match the active dimension filters.
 * If a filter is empty or null, it's considered to match all values.
 * 
 * @param rows - Raw SDMX data rows
 * @param dimFilters - Active dimension filters
 * @returns Filtered data rows
 */
function applyDimensionFilters(
  rows: Record<string, unknown>[],
  dimFilters: DimFilters
): Record<string, unknown>[] {
  return rows.filter((row) =>
    Object.entries(dimFilters || {}).every(([dimension, filterValues]) => {
      // Empty or null filters match all values
      if (!filterValues || filterValues.length === 0) {
        return true;
      }
      
      const rowValue = row[dimension] as string | number;
      return (filterValues as (string | number)[]).includes(rowValue);
    })
  );
}

// =====================================================
// COLUMN KEY GENERATION FUNCTIONS
// =====================================================

/**
 * Generates unique column keys and their corresponding header paths.
 * 
 * This function processes the filtered data to create unique identifiers
 * for each value column and builds the hierarchical label structure
 * needed for nested column headers.
 * 
 * @param filteredRows - Data rows after dimension filtering
 * @param colDims - Array of column dimension IDs
 * @param dimValueIndex - Mapping of dimension values to indices
 * @returns Object containing sorted column keys and header paths
 */
function generateColumnKeysAndPaths(
  filteredRows: Record<string, unknown>[],
  colDims: string[],
  dimValueIndex: ParsedSDMX['dimValueIndex']
): {
  uniqueColKeys: string[];
  headerPaths: Map<string, HeaderPath>;
} {
  const headerPaths = new Map<string, HeaderPath>();
    const uniqueColKeySet = new Set<string>();

  // Process each row to extract column information
  for (const row of filteredRows) {
    const columnInfo = extractColumnInfoFromRow(row, colDims, dimValueIndex);
    
    if (columnInfo) {
      uniqueColKeySet.add(columnInfo.key);
      headerPaths.set(columnInfo.key, columnInfo.path);
    }
  }
  
  // Sort column keys based on dimension indices
  const uniqueColKeys = sortColumnKeysByIndices(uniqueColKeySet, headerPaths);
  
  return { uniqueColKeys, headerPaths };
}

/**
 * Extracts column information from a single data row.
 * 
 * Creates the column key by joining dimension labels and builds
 * the header path with both labels and indices for sorting.
 * 
 * @param row - Single data row
 * @param colDims - Column dimension IDs
 * @param dimValueIndex - Index mapping for dimensions
 * @returns Column key and path information, or null if invalid
 */
function extractColumnInfoFromRow(
  row: Record<string, unknown>,
  colDims: string[],
  dimValueIndex: ParsedSDMX['dimValueIndex']
): { key: string; path: HeaderPath } | null {
  const labels = colDims.map((dimensionId) =>
    (row as Record<string, unknown>)[`${dimensionId}_name`] ?? 
    (row as Record<string, unknown>)[dimensionId]
  );
  
  // Check for empty labels and log warning
  const emptyLabels = labels.filter(label => 
    !label || (typeof label === 'string' && !label.trim())
  );
  
  if (emptyLabels.length > 0) {
    console.warn('⚠️ Found empty labels in column generation:', {
      colDims,
      labels,
      emptyLabels,
      record: row
    });
  }
  
  const columnKey = (labels as (string | Primitive)[]).join(ROW_KEY_SEPARATOR);
  const indices = colDims.map((dimensionId) => {
    const value = (row as Record<string, unknown>)[dimensionId] as Primitive;
    return dimValueIndex[dimensionId]?.get?.(value) ?? 0;
  });
  
  return {
    key: columnKey,
    path: {
      labels: labels as (string | Primitive)[],
      indices,
    },
  };
}

/**
 * Sorts column keys based on their dimension indices.
 * 
 * Uses a lexicographic comparison of the dimension indices to ensure
 * that columns appear in the correct order based on the original
 * dimension value ordering.
 * 
 * @param colKeySet - Set of unique column keys
 * @param headerPaths - Mapping from keys to header paths
 * @returns Sorted array of column keys
 */
function sortColumnKeysByIndices(
  colKeySet: Set<string>,
  headerPaths: Map<string, HeaderPath>
): string[] {
  return Array.from(colKeySet).sort((keyA, keyB) => {
    const indicesA = headerPaths.get(keyA)?.indices || [];
    const indicesB = headerPaths.get(keyB)?.indices || [];
    
    const maxLength = Math.max(indicesA.length, indicesB.length);
    
    for (let i = 0; i < maxLength; i++) {
      const indexA = indicesA[i] ?? -1;
      const indexB = indicesB[i] ?? -1;
      
      if (indexA !== indexB) {
        return indexA - indexB;
      }
    }
    
      return 0;
    });
}

// =====================================================
// ROW HEADER FUNCTIONS
// =====================================================

/**
 * Creates column definitions for row headers.
 * 
 * Row headers represent the dimensions that define the rows of the table.
 * Each row dimension becomes a fixed-position column on the left side
 * of the table.
 * 
 * @param rowDims - Array of row dimension IDs
 * @param dimById - Mapping from dimension IDs to dimension metadata
 * @returns Array of column definitions for row headers
 */
function createRowHeaderColumns(
  rowDims: string[],
  dimById: ParsedSDMX['dimById']
): TableColumnsType<TableRow> {
  return rowDims.map((dimensionId, index) => ({
    title: (
      <div data-part="row-header-title" data-index={index}>
        {dimById?.[dimensionId]?.name ?? dimensionId}
      </div>
    ),
    dataIndex: dimensionId,
    fixed: FIXED_COLUMN_POSITION,
    width: DEFAULT_ROW_HEADER_WIDTH,
    className: ROW_HEADER_CLASS,
    onCell: (record: TableRow) => ({
      'data-part': 'row-header',
      'data-index': String(index),
      'data-row-key': String(record.key),
    } as React.HTMLAttributes<HTMLElement>),
  }));
}

// =====================================================
// DATA TRANSFORMATION FUNCTIONS
// =====================================================

/**
 * Transforms filtered data into table rows with row grouping support.
 * 
 * This function handles the complex process of organizing flat data into
 * a table structure with proper row grouping based on row sections.
 * Each row section creates a group header followed by the data rows
 * for that section.
 * 
 * @param filteredRows - Data after dimension filtering
 * @param rowSectionDims - Dimensions used for row sectioning
 * @param rowDims - Dimensions that define table rows
 * @param colDims - Dimensions that define table columns
 * @param dimFilters - Active filters for dimensions
 * @param dimById - Dimension metadata mapping
 * @returns Transformed table data with groups and rows
 */
function transformDataWithRowGroups(
  filteredRows: Record<string, unknown>[],
  rowSectionDims: string[],
  rowDims: string[],
  colDims: string[],
  dimFilters: DimFilters,
  dimById: ParsedSDMX['dimById']
): TableRow[] {
  // Generate all possible combinations of row section values
  const sectionCombinations = generateRowSectionCombinations(rowSectionDims, dimFilters, dimById);
  
  const tableData: TableRow[] = [];
  
  // Process each section combination
  sectionCombinations.forEach((combination, groupIndex) => {
    const sectionRows = filterRowsBySection(filteredRows, combination, rowSectionDims);
    
    if (sectionRows.length === 0) {
      return; // Skip empty sections
    }
    
    // Add group header if row sections exist
    if (rowSectionDims.length > 0 && combination) {
      const groupHeader = createGroupHeader(combination, groupIndex, rowSectionDims, dimById);
      tableData.push(groupHeader);
    }
    
    // Transform section data into table rows
    const dataRows = transformSectionIntoTableRows(
      sectionRows,
      groupIndex,
      rowDims,
      colDims
    );
    
    tableData.push(...dataRows);
  });
  
  return tableData;
}

/**
 * Generates all possible combinations of row section values.
 * 
 * Creates cartesian product of all row section dimensions to determine
 * what groups need to be created in the table.
 * 
 * @param rowSectionDims - Row section dimension IDs
 * @param dimFilters - Active dimension filters
 * @param dimById - Dimension metadata
 * @returns Array of section combinations
 */
function generateRowSectionCombinations(
  rowSectionDims: string[],
  dimFilters: DimFilters,
  dimById: ParsedSDMX['dimById']
): (Record<string, string | number> | null)[] {
  if (rowSectionDims.length === 0) {
    return [null]; // No sections, return single null combination
  }
  
  const sectionConfigs: RowSectionConfig[] = rowSectionDims.map((dimensionId) => {
    const filterValues = dimFilters[dimensionId] as (string | number)[] | null | undefined;
    const availableValues = filterValues && filterValues.length > 0
      ? filterValues
      : (dimById[dimensionId]?.values ?? []).map(idOf) as (string | number)[];
    
    return {
      dimId: dimensionId,
      ids: availableValues,
    };
  });
  
  const combinations = cartesianProduct(sectionConfigs.map(config => config.ids));
  
  return combinations.map(valueArray =>
    Object.fromEntries(
      valueArray.map((value, index) => [sectionConfigs[index].dimId, value])
    )
  );
}

/**
 * Filters data rows to include only those matching a specific section combination.
 * 
 * @param rows - All filtered data rows
 * @param combination - Section combination to match
 * @param rowSectionDims - Row section dimension IDs
 * @returns Rows that match the section combination
 */
function filterRowsBySection(
  rows: Record<string, unknown>[],
  combination: Record<string, string | number> | null,
  rowSectionDims: string[]
): Record<string, unknown>[] {
  if (!combination) {
    return rows; // No section filtering needed
  }
  
  return rows.filter(row =>
    rowSectionDims.every(dimensionId =>
      (row as Record<string, unknown>)[dimensionId] === combination[dimensionId]
    )
  );
}

/**
 * Creates a group header row for a row section.
 * 
 * Group headers span across all columns and display information about
 * the current row section grouping.
 * 
 * @param combination - Section combination values (guaranteed non-null)
 * @param groupIndex - Index of the current group
 * @param rowSectionDims - Row section dimension IDs
 * @param dimById - Dimension metadata
 * @returns Table row representing the group header
 */
function createGroupHeader(
  combination: Record<string, string | number>,
  groupIndex: number,
  rowSectionDims: string[],
  dimById: ParsedSDMX['dimById']
): TableRow {
  const groupLines = rowSectionDims.map((dimensionId) => {
    const dimension = dimById[dimensionId];
    const value = combination[dimensionId];
    
    // Find the display name for the value
    const valueObject = (dimension?.values || []).find((v: SdmxValue) => idOf(v) === value);
    const displayName = valueObject?.name ?? String(value);
    
    return `${dimension?.name ?? dimensionId}: ${displayName}`;
  });
  
  return {
    key: `__group_${groupIndex}__`,
    _isGroup: true,
    _groupLines: groupLines,
  };
}

/**
 * Transforms section data into individual table rows.
 * 
 * Groups data by row dimensions and creates one table row for each
 * unique combination of row dimension values.
 * 
 * @param sectionRows - Data rows for this section
 * @param groupIndex - Index of the current group
 * @param rowDims - Row dimension IDs
 * @param colDims - Column dimension IDs
 * @returns Array of table rows for this section
 */
function transformSectionIntoTableRows(
  sectionRows: Record<string, unknown>[],
  groupIndex: number,
  rowDims: string[],
  colDims: string[]
): TableRow[] {
  const rowMap = new Map<string, TableRow>();
  
  for (const dataRow of sectionRows) {
    // Create row key from row dimension values
    const rowKey = rowDims
      .map(dimensionId =>
        (dataRow as Record<string, unknown>)[`${dimensionId}_name`] ??
        (dataRow as Record<string, unknown>)[dimensionId]
      )
      .join(ROW_KEY_SEPARATOR);
    
    // Create or get existing table row
    if (!rowMap.has(rowKey)) {
      const tableRow: TableRow = { key: `${groupIndex}__${rowKey}` };
      
      // Set row dimension values
      rowDims.forEach(dimensionId => {
        tableRow[dimensionId] = (dataRow as Record<string, unknown>)[`${dimensionId}_name`] ??
          (dataRow as Record<string, unknown>)[dimensionId];
      });
      
      rowMap.set(rowKey, tableRow);
    }
    
    // Create column key and set the value
    const columnLabels = colDims.map(dimensionId =>
      (dataRow as Record<string, unknown>)[`${dimensionId}_name`] ??
      (dataRow as Record<string, unknown>)[dimensionId]
    );
    const columnKey = (columnLabels as (string | Primitive)[]).join(ROW_KEY_SEPARATOR);
    
    const tableRow = rowMap.get(rowKey) as TableRow;
    tableRow[columnKey] = (dataRow as Record<string, unknown>).value as number | null | undefined;
  }
  
  return Array.from(rowMap.values());
}

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

/**
 * Generates the cartesian product of multiple arrays.
 * 
 * This utility function creates all possible combinations from multiple
 * arrays, which is essential for generating row section combinations.
 * 
 * @param arrays - Array of arrays to compute cartesian product for
 * @returns Array of all possible combinations
 * 
 * @example
 * ```typescript
 * cartesianProduct([['A', 'B'], [1, 2]]) 
 * // Returns: [['A', 1], ['A', 2], ['B', 1], ['B', 2]]
 * ```
 */
function cartesianProduct<T>(arrays: T[][]): T[][] {
  return arrays.reduce<T[][]>(
    (accumulator, currentArray) =>
      accumulator.flatMap(existingCombination =>
        currentArray.map(currentValue => [...existingCombination, currentValue])
      ),
    [[]] // Start with array containing empty array
  );
}