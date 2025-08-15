import React, { useEffect, useState } from 'react';
import { Popover, Select, Tag, Button } from 'antd';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { SdmxDimension } from '../../sdmx-data-parser/types';
import type { PivotLayout } from '../types';
import { idOf, nameOf } from '../../sdmx-data-parser/utils';

export function SortableFilterPill({ id, dim, zone, selectedValues, onApplySelected, badgeText, onRemove }:
  { id: string; dim?: SdmxDimension; zone: keyof PivotLayout | 'available'; selectedValues?: (string | number)[] | null; onApplySelected: (vals: (string | number)[] | null) => void; badgeText: string | number; onRemove?: () => void; }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition } as React.CSSProperties;
  const [open, setOpen] = useState(false);
  const [temp, setTemp] = useState<(string | number)[] | null>(selectedValues ?? null);
  useEffect(() => { if (open) setTemp(selectedValues ?? null); }, [open, selectedValues]);
  const options = (dim?.values || []).map((v) => ({ value: idOf(v) as string | number, label: String(nameOf(v) ?? idOf(v)) }));
  const content = (
    <div style={{ maxWidth: 340 }} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <Select style={{ width: 320 }} mode="multiple" allowClear showSearch placeholder="All values" value={temp ?? []} onChange={(vals) => setTemp(vals.length ? (vals as (string | number)[]) : null)} options={options} filterOption={(input, option) => ((option?.label as string) ?? '').toLowerCase().includes(input.toLowerCase())} />
      <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button size="small" onClick={() => setTemp(null)}>Chọn tất cả</Button>
        <div style={{ flex: 1 }} />
        <Button size="small" onClick={() => setOpen(false)}>Cancel</Button>
        <Button type="primary" size="small" onClick={() => { onApplySelected(temp); setOpen(false); }}>Apply</Button>
      </div>
    </div>
  );
  return (
    <Popover trigger={["click"]} open={open} onOpenChange={setOpen} placement="bottomLeft" content={content} overlayStyle={{ padding: 8 }}>
      <div ref={setNodeRef} style={style} className={`inline-flex items-center gap-2 rounded-2xl px-3 py-1 border bg-white ${isDragging ? 'shadow-lg' : ''}`}>
        <Tag className="m-0" color="blue">{dim?.name ?? dim?.id}</Tag>
        <Tag className="m-0" color="green">{badgeText}</Tag>
        {zone !== 'available' && (<span onClick={(e) => { e.stopPropagation(); onRemove?.(); }} title="Đưa về Available" style={{ cursor: 'pointer', fontWeight: 600 }}>×</span>)}
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <span {...(attributes as any)} {...(listeners as any)} style={{ cursor: 'grab', userSelect: 'none' }} title="Kéo để di chuyển">⋮⋮</span>
      </div>
    </Popover>
  );
}


