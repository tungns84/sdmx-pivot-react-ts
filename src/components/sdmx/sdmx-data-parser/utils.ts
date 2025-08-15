import type { Primitive, SdmxValue } from "./types";

export const idOf = (v: unknown): Primitive => {
  const anyV = v as SdmxValue | Primitive;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (anyV && ((anyV as any).id ?? (anyV as any).value ?? (anyV as any).code)) ?? anyV;
};

export const nameOf = (v: unknown): string | Primitive => {
  const anyV = v as SdmxValue | Primitive;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (anyV && ((anyV as any).name ?? (anyV as any).label ?? (anyV as any).title)) ?? (anyV as Primitive);
};

export const buildIndexMap = (values: SdmxValue[] = []): Map<Primitive, number> => {
  const mp = new Map<Primitive, number>();
  values.forEach((v, i) => mp.set(idOf(v), i));
  return mp;
};

export const sortBy = <T,>(arr: T[], sel: (t: T) => number | null | undefined): T[] =>
  [...arr].sort((a, b) => {
    const A = sel(a);
    const B = sel(b);
    const ai = A == null ? Number.POSITIVE_INFINITY : (A as number);
    const bi = B == null ? Number.POSITIVE_INFINITY : (B as number);
    return ai - bi;
  });


