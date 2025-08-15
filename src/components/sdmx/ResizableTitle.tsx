import React from "react";
import { Resizable } from "react-resizable";

export type ResizableTitleProps = React.ThHTMLAttributes<HTMLTableCellElement> & {
  onResize?: (e: unknown, data: { size: { width: number; height: number } }) => void;
  width?: number;
};

export function ResizableTitle(props: ResizableTitleProps): JSX.Element {
  const { onResize, width, children, ...rest } = props;
  const styleCommon: React.CSSProperties = {
    position: "relative",
    background: "#FFF7CC",
    color: "#000",
    fontWeight: 600,
    borderBottom: "2px solid #E6D28A",
  };
  if (!width || !onResize) return <th {...rest} style={styleCommon}>{children}</th>;
  return (
    <Resizable
      width={width}
      height={0}
      handle={<span className="react-resizable-handle" onClick={(e) => e.stopPropagation()} />}
      onResize={onResize as never}
      draggableOpts={{ enableUserSelectHack: false }}
    >
      <th {...rest} style={{ ...styleCommon, width }}>{children}</th>
    </Resizable>
  );
}


