import React, { useState } from 'react';
import { Card, Collapse, Button, Typography, Space, Tag, Divider } from 'antd';
import { BugOutlined, EyeOutlined, TableOutlined } from '@ant-design/icons';
import type { TableColumnsType } from 'antd';
import type { TableRow } from '../sdmx-data-table/types';

const { Text, Title } = Typography;
const { Panel } = Collapse;

interface DebugPanelProps {
  columns: TableColumnsType<TableRow>;
  data: TableRow[];
  leftCols: any[];
  uniqueColKeys: string[];
  headerPaths: Map<string, { labels: (string | unknown)[]; indices: number[] }>;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({
  columns,
  data,
  leftCols,
  uniqueColKeys,
  headerPaths
}) => {
  const [visible, setVisible] = useState(false);

  const renderColumnStructure = (cols: any[], level = 0): React.ReactNode => {
    return cols.map((col, index) => (
      <div key={col.key || index} style={{ marginLeft: level * 20, marginBottom: 8 }}>
        <Space>
          <Tag color={col.fixed ? 'blue' : 'default'}>
            {col.key || `col-${index}`}
          </Tag>
          <Text strong>{typeof col.title === 'string' ? col.title : 'React Element'}</Text>
          {col.dataIndex && <Tag color="green">dataIndex: {col.dataIndex}</Tag>}
          {col.colSpan && <Tag color="orange">colSpan: {col.colSpan}</Tag>}
          {(col as any).__headerRowSpan && <Tag color="red">rowSpan: {(col as any).__headerRowSpan}</Tag>}
          {col.fixed && <Tag color="purple">fixed: {col.fixed}</Tag>}
        </Space>
        {col.children && (
          <div style={{ marginTop: 4 }}>
            {renderColumnStructure(col.children, level + 1)}
          </div>
        )}
      </div>
    ));
  };

  const renderHeaderPaths = () => {
    return Array.from(headerPaths.entries()).map(([key, value]) => (
      <div key={key} style={{ marginBottom: 4 }}>
        <Text code>{key}</Text>: 
        <Tag color="blue">{value.labels.join(' → ')}</Tag>
        <Tag color="green">indices: [{value.indices.join(', ')}]</Tag>
      </div>
    ));
  };

  const renderDataSample = () => {
    const sample = data.slice(0, 3);
    return sample.map((row, index) => (
      <div key={index} style={{ marginBottom: 8 }}>
        <Text strong>Row {index + 1}:</Text>
        <div style={{ marginLeft: 16 }}>
          {Object.entries(row).map(([key, value]) => (
            <div key={key}>
              <Text code>{key}</Text>: {JSON.stringify(value)}
            </div>
          ))}
        </div>
      </div>
    ));
  };

  if (!visible) {
    return (
      <Button
        type="primary"
        icon={<BugOutlined />}
        onClick={() => setVisible(true)}
        style={{ position: 'fixed', top: 16, right: 16, zIndex: 1000 }}
      >
        Debug
      </Button>
    );
  }

  return (
    <Card
      title={
        <Space>
          <BugOutlined />
          <Title level={4} style={{ margin: 0 }}>Debug Panel</Title>
          <Button size="small" onClick={() => setVisible(false)}>Đóng</Button>
        </Space>
      }
      style={{
        position: 'fixed',
        top: 16,
        right: 16,
        width: 600,
        maxHeight: '80vh',
        overflow: 'auto',
        zIndex: 1000,
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
      }}
    >
      <Collapse defaultActiveKey={['columns']}>
        <Panel header={<><TableOutlined /> Column Structure</>} key="columns">
          <div style={{ maxHeight: 300, overflow: 'auto' }}>
            {renderColumnStructure(columns)}
          </div>
        </Panel>

        <Panel header={<><EyeOutlined /> Header Paths</>} key="headers">
          <div style={{ maxHeight: 200, overflow: 'auto' }}>
            <Text strong>Unique Keys ({uniqueColKeys.length}):</Text>
            <div style={{ marginBottom: 12 }}>
              {uniqueColKeys.map(key => <Tag key={key}>{key}</Tag>)}
            </div>
            <Divider />
            <Text strong>Header Paths:</Text>
            <div>{renderHeaderPaths()}</div>
          </div>
        </Panel>

        <Panel header="Left Columns" key="leftcols">
          <div>
            <Text strong>Left Columns ({leftCols.length}):</Text>
            {leftCols.map((col, index) => (
              <div key={index} style={{ marginLeft: 16 }}>
                <Tag>{col.key || `left-${index}`}</Tag>
                <Text>{col.title || 'No title'}</Text>
              </div>
            ))}
          </div>
        </Panel>

        <Panel header="Data Sample" key="data">
          <div style={{ maxHeight: 200, overflow: 'auto' }}>
            <Text strong>Total Rows: {data.length}</Text>
            <Divider />
            {renderDataSample()}
          </div>
        </Panel>

        <Panel header="Table Stats" key="stats">
          <Space direction="vertical">
            <Text>📊 <strong>Columns:</strong> {columns.length}</Text>
            <Text>📋 <strong>Data Rows:</strong> {data.length}</Text>
            <Text>🔗 <strong>Unique Col Keys:</strong> {uniqueColKeys.length}</Text>
            <Text>📍 <strong>Header Paths:</strong> {headerPaths.size}</Text>
            <Text>◀️ <strong>Left Columns:</strong> {leftCols.length}</Text>
          </Space>
        </Panel>
      </Collapse>
    </Card>
  );
};
