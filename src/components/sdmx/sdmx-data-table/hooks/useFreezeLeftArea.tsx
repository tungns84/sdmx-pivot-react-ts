import { useState, useRef, useEffect } from 'react';

// =====================================================
// CONSTANTS
// =====================================================

/** Z-index values for sticky positioning */
const STICKY_Z_INDEX = {
  HEADER: '4',
  BODY: '2',
} as const;

/** CSS position value for sticky elements */
const STICKY_POSITION = 'sticky';

/** Debounce delay for DOM style applications */
const STYLE_APPLICATION_DELAY = {
  IMMEDIATE: 100,
  ON_CHANGE: 50,
} as const;

// =====================================================
// TYPES
// =====================================================

/** Configuration for the freeze left area functionality */
interface FreezeLeftAreaConfig {
  /** Whether the left area should be frozen initially */
  initialFrozen?: boolean;
}

/** Return type for the useFreezeLeftArea hook */
interface FreezeLeftAreaReturn {
  /** Whether the left area is currently frozen */
  frozenLeftArea: boolean;
  /** Function to toggle the frozen state */
  toggleFreezeLeftArea: () => void;
  /** Ref to be attached to the table container */
  tableRef: React.RefObject<HTMLDivElement>;
}

// =====================================================
// CUSTOM HOOK
// =====================================================

/**
 * Custom hook for managing the freeze left area functionality in SDMX data tables.
 * 
 * This hook encapsulates all the complex logic required to freeze the left portion
 * of the table (row headers + prefix headers + info column) while keeping the
 * value columns scrollable. It handles:
 * 
 * - State management for the freeze toggle
 * - DOM manipulation to override Ant Design's inline styles
 * - Scroll synchronization between header and body elements
 * - Proper positioning calculations for accumulated left offsets
 * - Cleanup of event listeners and timeouts
 * 
 * The freeze functionality works by:
 * 1. Applying sticky positioning to frozen cells
 * 2. Calculating accumulated left offsets to prevent overlapping
 * 3. Synchronizing horizontal scroll between table header and body
 * 4. Re-applying styles when table structure changes
 * 
 * @param config - Optional configuration for initial state
 * @returns Object containing frozen state, toggle function, and table ref
 * 
 * @example
 * ```typescript
 * const { frozenLeftArea, toggleFreezeLeftArea, tableRef } = useFreezeLeftArea({
 *   initialFrozen: false
 * });
 * 
 * return (
 *   <div ref={tableRef}>
 *     <Button onClick={toggleFreezeLeftArea}>
 *       {frozenLeftArea ? 'Unfreeze' : 'Freeze'}
 *     </Button>
 *     <Table />
 *   </div>
 * );
 * ```
 */
export function useFreezeLeftArea(config: FreezeLeftAreaConfig = {}): FreezeLeftAreaReturn {
  const { initialFrozen = false } = config;
  
  // =====================================================
  // STATE AND REFS
  // =====================================================
  
  const [frozenLeftArea, setFrozenLeftArea] = useState<boolean>(initialFrozen);
  const tableRef = useRef<HTMLDivElement>(null);
  
  // =====================================================
  // TOGGLE FUNCTION
  // =====================================================
  
  /**
   * Toggles the frozen state of the left area.
   * This will trigger the useEffect hooks to apply or remove styling.
   */
  const toggleFreezeLeftArea = (): void => {
    setFrozenLeftArea(prev => !prev);
  };
  
  // =====================================================
  // MAIN EFFECT - SCROLL SYNC AND INITIAL STYLING
  // =====================================================
  
  useEffect(() => {
    if (!frozenLeftArea || !tableRef.current) {
      return;
    }

    const tableContainer = tableRef.current;
    const headerElement = tableContainer.querySelector('.ant-table-header');
    const bodyElement = tableContainer.querySelector('.ant-table-body');

    if (!headerElement || !bodyElement) {
      return;
    }

    // Apply sticky positioning with proper left offsets
    const applyStickyStyles = (): void => {
      applyHeaderStickyStyles(tableContainer);
      applyBodyStickyStyles(tableContainer);
    };

    // Apply styles immediately and with delay for robustness
    applyStickyStyles();
    const immediateTimeoutId = setTimeout(applyStickyStyles, STYLE_APPLICATION_DELAY.IMMEDIATE);

    // Setup bidirectional scroll synchronization
    const cleanupHeaderSync = setupScrollSync(headerElement, bodyElement);
    const cleanupBodySync = setupScrollSync(bodyElement, headerElement);

    return () => {
      clearTimeout(immediateTimeoutId);
      cleanupHeaderSync();
      cleanupBodySync();
    };
  }, [frozenLeftArea]);
  
  // =====================================================
  // STRUCTURAL CHANGE EFFECT - RE-APPLY STYLES
  // =====================================================
  
  useEffect(() => {
    if (!frozenLeftArea || !tableRef.current) {
      return;
    }

    const applyStyles = (): void => {
      const tableContainer = tableRef.current;
      if (!tableContainer) return;
      
      applyHeaderStickyStyles(tableContainer);
      applyBodyStickyStyles(tableContainer);
    };

    // Re-apply styles after DOM structure changes
    const timeoutId = setTimeout(applyStyles, STYLE_APPLICATION_DELAY.ON_CHANGE);
    return () => clearTimeout(timeoutId);
  }, [frozenLeftArea]); // Note: Dependencies should be added by the consuming component
  
  return {
    frozenLeftArea,
    toggleFreezeLeftArea,
    tableRef,
  };
}

// =====================================================
// PRIVATE HELPER FUNCTIONS
// =====================================================

/**
 * Applies sticky positioning and accumulated left offsets to header cells.
 * 
 * Header cells need higher z-index to appear above body cells when scrolling.
 * The accumulated left calculation ensures frozen columns stack properly
 * without overlapping.
 */
function applyHeaderStickyStyles(tableContainer: HTMLDivElement): void {
  const headerRows = tableContainer.querySelectorAll('.ant-table-thead tr');
  
  headerRows.forEach((row: any) => {
    let accumulatedLeft = 0;
    const frozenCells = row.querySelectorAll('.ant-table-cell-fix-left');
    
    frozenCells.forEach((cell: any) => {
      if (cell) {
        applyStickyStyleToCell(cell, accumulatedLeft, STICKY_Z_INDEX.HEADER);
        accumulatedLeft += cell.offsetWidth;
      }
    });
  });
}

/**
 * Applies sticky positioning and accumulated left offsets to body cells.
 * 
 * Body cells use lower z-index than headers but higher than normal content.
 * The left positioning must match exactly with the header cells for proper
 * column alignment.
 */
function applyBodyStickyStyles(tableContainer: HTMLDivElement): void {
  const bodyRows = tableContainer.querySelectorAll('.ant-table-tbody tr');
  
  bodyRows.forEach((row: any) => {
    let accumulatedLeft = 0;
    const frozenCells = row.querySelectorAll('.ant-table-cell-fix-left');
    
    frozenCells.forEach((cell: any) => {
      if (cell) {
        applyStickyStyleToCell(cell, accumulatedLeft, STICKY_Z_INDEX.BODY);
        accumulatedLeft += cell.offsetWidth;
      }
    });
  });
}

/**
 * Applies sticky positioning properties to a single table cell.
 * 
 * This function directly manipulates the DOM style properties to override
 * Ant Design's inline styles, which would otherwise prevent proper sticky
 * positioning with accumulated left offsets.
 */
function applyStickyStyleToCell(cell: HTMLElement, leftOffset: number, zIndex: string): void {
  cell.style.position = STICKY_POSITION;
  cell.style.left = `${leftOffset}px`;
  cell.style.zIndex = zIndex;
}

/**
 * Sets up scroll synchronization between two table elements.
 * 
 * When one element scrolls horizontally, the other element is automatically
 * synchronized to maintain alignment between headers and body content.
 * Uses requestAnimationFrame for smooth performance and prevents infinite
 * scroll loops with a simple flag mechanism.
 * 
 * @param source - Element that triggers scroll events
 * @param target - Element that should follow the scroll position
 * @returns Cleanup function to remove event listeners
 */
function setupScrollSync(source: Element, target: Element): () => void {
  let isScrolling = false;
  
  const handleScroll = (): void => {
    if (isScrolling) return;
    
    isScrolling = true;
    target.scrollLeft = source.scrollLeft;
    
    requestAnimationFrame(() => {
      isScrolling = false;
    });
  };

  source.addEventListener('scroll', handleScroll, { passive: true });
  return () => source.removeEventListener('scroll', handleScroll);
}
