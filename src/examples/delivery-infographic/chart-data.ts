import {formatLocale} from 'd3-format';
import {scaleBand, scaleLinear} from 'd3-scale';

const locales = {
  'ru-RU': {decimal: ',', thousands: '\u202f', grouping: [3], currency: ['', ''] as [string, string], minus: '−'},
  'en-US': {decimal: '.', thousands: ',', grouping: [3], currency: ['', ''] as [string, string], minus: '−'},
};

type ChartLocale = keyof typeof locales;
export interface BarChartCategory {
  readonly id: string;
  readonly label: string;
  readonly value: number;
}
export interface BarChartData {
  readonly title: string;
  readonly unit: string;
  readonly source: string;
  readonly locale: ChartLocale;
  readonly categories: readonly BarChartCategory[];
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError('Ожидается объект данных диаграммы.');
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, field: string, maximum: number) {
  const clean = typeof value === 'string' ? value.trim().replace(/\s+/gu, ' ') : '';
  if (!clean || Array.from(clean).length > maximum || /[\p{Cc}\p{Cf}]/u.test(clean)) {
    throw new RangeError(`Поле «${field}» должно содержать от 1 до ${maximum} видимых символов.`);
  }
  return clean;
}

export function readBarChartData(input: unknown): BarChartData {
  const data = record(input);
  const title = text(data.title, 'title',64);
  const unit = text(data.unit, 'unit',28);
  const source = text(data.source, 'source',110);
  const locale = data.locale;
  if (locale !== 'ru-RU' && locale !== 'en-US') {
    throw new RangeError('Поле «locale» должно быть ru-RU или en-US.');
  }
  if (!Array.isArray(data.categories) || data.categories.length < 1 || data.categories.length > 8) {
    throw new RangeError('Диаграмме нужны от 1 до 8 категорий.');
  }
  const ids = new Set<string>();
  const categories = Array.from(data.categories, (item, index): BarChartCategory => {
    const row = record(item);
    const field = `categories[${index}]`;
    const id = text(row.id, field + '.id',40);
    if (ids.has(id)) throw new RangeError(`Повторяется ID категории «${id}».`);
    ids.add(id);
    const label = text(row.label, field + '.label',56);
    if (typeof row.value !== 'number' || !Number.isFinite(row.value)) {
      throw new RangeError(`Категория «${label}» требует конечного числового значения.`);
    }
    return {id,label,value: row.value === 0 ? 0 : row.value};
  });
  return {title,unit,source,locale,categories};
}

function chartFormats(locale: ChartLocale) {
  const {decimal, thousands, minus} = locales[locale];
  const d3 = formatLocale(locales[locale]);
  const integer = d3.format(',d');
  const short = d3.format('.4~g');
  const decimalTick = d3.format(',.6~f');
  const exact = (value: number) => {
    if (Number.isSafeInteger(value)) return integer(value);
    const canonical = String(value);
    const [mantissa, exponent] = canonical.split('e');
    const [whole, fraction] = mantissa.split('.');
    const grouped = exponent ? whole : whole.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
    const displayed = grouped + (fraction ? decimal + fraction : '') + (exponent ? 'e' + exponent : '');
    return displayed.replaceAll('-', minus);
  };
  const tick = (value: number, extreme: boolean) => {
    const magnitude = Math.abs(value);
    if (value===0 || (magnitude>=1e-4 && magnitude<1e6)) return decimalTick(value);
    if (!extreme) return short(value);
    const label = exact(value);
    return label.length<=11 ? label : '≈' + short(value);
  };
  return {exact, tick};
}

export const barPlot = {left:142, right:926, top:162, bottom:389} as const;

export function makeBarChart(input: unknown) {
  const data = readBarChartData(input);
  const format = chartFormats(data.locale);
  const values = data.categories.map(category => category.value);
  const amplitude = Math.max(...values.map(Math.abs));
  const minimum = Math.min(0,...values);
  const maximum = Math.max(0,...values);
  const extent = amplitude || 1;
  // Normalize before scaling so opposite finite extremes never subtract to Infinity.
  const scale = scaleLinear().domain([minimum / extent, amplitude ? maximum / extent : 1])
    .range([barPlot.bottom,barPlot.top]);
  const y = (value: number) => scale(value / extent);
  const baseline = y(0);
  const extreme = amplitude !== 0 && (amplitude < 1e-250 || amplitude > 1e250);
  const axisValues = amplitude === 0 ? [0]
    : extreme
      ? [minimum,0,maximum]
      : scaleLinear().domain([minimum,maximum]).ticks(4);
  const shownTicks = [0];
  for (const tick of axisValues) {
    if (shownTicks.every(previous=>Math.abs(y(tick)-y(previous))>=36)) shownTicks.push(tick);
  }
  const ticks = shownTicks.sort((a,b)=>a-b).map(value=>({
    value,y:y(value),label:format.tick(value,extreme),
  }));
  const bands = scaleBand().domain(data.categories.map(category=>category.id))
    .range([barPlot.left,barPlot.right]).padding(.24);
  const width = Math.min(82,bands.bandwidth());
  const largest = Math.max(...values);
  const leaders = data.categories.filter(category=>category.value === largest);
  const maximumId = amplitude && leaders.length === 1 ? leaders[0].id : null;
  const bars = data.categories.map(category => {
    const center = bands(category.id)! + bands.bandwidth()/2;
    const end = y(category.value);
    return {...category, center, width, end, labelValue:format.exact(category.value)};
  });
  return {data,bars,baseline,ticks,maximumId};
}
