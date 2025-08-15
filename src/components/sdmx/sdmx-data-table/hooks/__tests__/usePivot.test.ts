import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePivot } from '../usePivot';
import type { ParsedSDMX, SdmxDimension } from '../../../sdmx-data-parser/types';
import type { PivotLayout, DimFilters } from '../../types';

describe('usePivot', () => {
  const mockDimensions: SdmxDimension[] = [
    {
      id: 'REF_AREA',
      name: 'Địa bàn hành chính',
      values: [
        { id: 'HN', name: 'Hà Nội' },
        { id: 'HCM', name: 'TP. Hồ Chí Minh' }
      ]
    },
    {
      id: 'TIME_PERIOD',
      name: 'Thời gian',
      values: [
        { id: '2023', name: '2023' },
        { id: '2024', name: '2024' }
      ]
    },
    {
      id: 'URBAN_RURAL',
      name: 'Thành thị, nông thôn',
      values: [
        { id: 'TOTAL', name: 'Tổng số' },
        { id: 'URBAN', name: 'Thành thị' }
      ]
    }
  ];

  const mockParsedData: ParsedSDMX = {
    dimensions: mockDimensions,
    observations: [
      {
        key: 'HN.2023.TOTAL',
        dimensions: { REF_AREA: 'HN', TIME_PERIOD: '2023', URBAN_RURAL: 'TOTAL' },
        value: 100,
        attributes: {}
      },
      {
        key: 'HN.2023.URBAN',
        dimensions: { REF_AREA: 'HN', TIME_PERIOD: '2023', URBAN_RURAL: 'URBAN' },
        value: 80,
        attributes: {}
      },
      {
        key: 'HCM.2024.TOTAL',
        dimensions: { REF_AREA: 'HCM', TIME_PERIOD: '2024', URBAN_RURAL: 'TOTAL' },
        value: 200,
        attributes: {}
      }
    ]
  };

  const mockLayout: PivotLayout = {
    rowSections: ['REF_AREA'],
    rows: [],
    columns: ['TIME_PERIOD', 'URBAN_RURAL']
  };

  const mockFilters: DimFilters = {};

  it('should generate correct pivot data structure', () => {
    const { result } = renderHook(() =>
      usePivot(mockParsedData, mockLayout, mockFilters)
    );

    expect(result.current.data).toBeDefined();
    expect(result.current.uniqueColKeys).toBeDefined();
    expect(result.current.headerPaths).toBeDefined();
    expect(result.current.leftCols).toBeDefined();
  });

  it('should create unique column keys from layout', () => {
    const { result } = renderHook(() =>
      usePivot(mockParsedData, mockLayout, mockFilters)
    );

    const { uniqueColKeys } = result.current;
    
    expect(uniqueColKeys).toContain('2023.TOTAL');
    expect(uniqueColKeys).toContain('2023.URBAN');
    expect(uniqueColKeys).toContain('2024.TOTAL');
    
    // Should have unique keys only
    expect(new Set(uniqueColKeys).size).toBe(uniqueColKeys.length);
  });

  it('should generate header paths correctly', () => {
    const { result } = renderHook(() =>
      usePivot(mockParsedData, mockLayout, mockFilters)
    );

    const { headerPaths } = result.current;
    
    expect(headerPaths.has('2023.TOTAL')).toBe(true);
    
    const path = headerPaths.get('2023.TOTAL');
    expect(path?.labels).toEqual(['2023', 'Tổng số']);
    expect(path?.indices).toEqual([0, 0]);
  });

  it('should create row section banners', () => {
    const { result } = renderHook(() =>
      usePivot(mockParsedData, mockLayout, mockFilters)
    );

    const { data } = result.current;
    
    // Should have banner rows for each REF_AREA value
    const bannerRows = data.filter(row => row._isGroup);
    expect(bannerRows.length).toBeGreaterThan(0);
    
    const hnBanner = bannerRows.find(row => 
      row._groupInfo?.some(info => info.value === 'HN')
    );
    expect(hnBanner).toBeDefined();
  });

  it('should handle empty layout gracefully', () => {
    const emptyLayout: PivotLayout = {
      rowSections: [],
      rows: [],
      columns: []
    };

    const { result } = renderHook(() =>
      usePivot(mockParsedData, emptyLayout, mockFilters)
    );

    expect(result.current.data).toBeDefined();
    expect(result.current.uniqueColKeys).toBeDefined();
    expect(result.current.leftCols).toBeDefined();
  });

  it('should apply filters correctly', () => {
    const filtersWithConstraint: DimFilters = {
      REF_AREA: ['HN'] // Only show Hanoi data
    };

    const { result } = renderHook(() =>
      usePivot(mockParsedData, mockLayout, filtersWithConstraint)
    );

    const { data } = result.current;
    
    // All data rows should be from HN only
    const dataRows = data.filter(row => !row._isGroup);
    dataRows.forEach(row => {
      expect(row.REF_AREA).toBe('HN');
    });
  });

  it('should handle missing observations gracefully', () => {
    const incompleteData: ParsedSDMX = {
      ...mockParsedData,
      observations: [] // No observations
    };

    const { result } = renderHook(() =>
      usePivot(incompleteData, mockLayout, mockFilters)
    );

    expect(result.current.data).toBeDefined();
    expect(result.current.data.length).toBeGreaterThanOrEqual(0);
  });
});
