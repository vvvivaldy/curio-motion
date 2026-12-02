import type {BarChartData} from './chart-data';

export const regionalChart = {
  title:'Баланс доставок по районам',
  unit:'тыс. доставок',
  source:'Учебный пример Curio Motion',
  locale:'ru-RU',
  categories:[
    {id:'north',label:'Северо-Западный район',value:-2.5},
    {id:'center',label:'Исторический центр',value:0},
    {id:'east',label:'Восточная промышленная зона',value:3.75},
    {id:'south',label:'Южный жилой квартал',value:6.25},
  ],
} as const satisfies BarChartData;

export const eightDistrictsChart = {
  title:'Баланс доставок по восьми районам',
  unit:'доставки',
  source:'Учебный пример Curio Motion',
  locale:'ru-RU',
  categories:[
    {id:'north',label:'Северо-Западный жилой район',value:-12500},
    {id:'center',label:'Исторический центр города',value:18400.5},
    {id:'east',label:'Восточная промышленная зона',value:8250.75},
    {id:'south',label:'Южный жилой квартал',value:-6400},
    {id:'river',label:'Набережная и речной вокзал',value:0},
    {id:'west',label:'Западный железнодорожный узел',value:18400.5},
    {id:'park',label:'Центральный парк и выставки',value:5200},
    {id:'airport',label:'Аэропортовый грузовой терминал',value:-2100.25},
  ],
} as const satisfies BarChartData;
