// The chart uses this small, typed subset of the pinned D3 modules.
declare module 'd3-format' {
  interface ChartNumberLocale {
    decimal: string;
    thousands: string;
    grouping: number[];
    currency: [string, string];
    minus: string;
  }
  export function formatLocale(locale: ChartNumberLocale): {
    format(specifier: string): (value: number) => string;
  };
}

declare module 'd3-scale' {
  interface LinearChartScale {
    (value: number): number;
    domain(values: readonly number[]): this;
    range(values: readonly number[]): this;
    ticks(count: number): number[];
  }
  interface BandChartScale {
    (id: string): number | undefined;
    domain(values: readonly string[]): this;
    range(values: readonly number[]): this;
    padding(value: number): this;
    bandwidth(): number;
  }
  export function scaleLinear(): LinearChartScale;
  export function scaleBand(): BandChartScale;
}
