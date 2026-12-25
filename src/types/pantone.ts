export interface GlobalPantone {
  id: string;
  code: string;
  hex: string;
  isCustom?: boolean;
}

export const DEFAULT_PANTONES: GlobalPantone[] = [
  { id: 'pms-485', code: 'PMS 485 C', hex: '#DA291C' },
  { id: 'pms-021', code: 'PMS 021 C', hex: '#FE5000' },
  { id: 'pms-116', code: 'PMS 116 C', hex: '#FFCD00' },
  { id: 'pms-3965', code: 'PMS 3965 C', hex: '#E1E000' },
  { id: 'pms-354', code: 'PMS 354 C', hex: '#00B140' },
  { id: 'pms-3262', code: 'PMS 3262 C', hex: '#00BFB3' },
  { id: 'pms-306', code: 'PMS 306 C', hex: '#00B5E2' },
  { id: 'pms-300', code: 'PMS 300 C', hex: '#005EB8' },
  { id: 'pms-286', code: 'PMS 286 C', hex: '#0033A0' },
  { id: 'pms-2685', code: 'PMS 2685 C', hex: '#330072' },
  { id: 'pms-2587', code: 'PMS 2587 C', hex: '#8246AF' },
  { id: 'pms-213', code: 'PMS 213 C', hex: '#E31C79' },
  { id: 'pms-199', code: 'PMS 199 C', hex: '#D50032' },
  { id: 'pms-172', code: 'PMS 172 C', hex: '#FA4616' },
  { id: 'pms-130', code: 'PMS 130 C', hex: '#F2A900' },
  { id: 'pms-7481', code: 'PMS 7481 C', hex: '#00B74F' },
  { id: 'pms-3125', code: 'PMS 3125 C', hex: '#00AEC7' },
  { id: 'pms-2728', code: 'PMS 2728 C', hex: '#0047BB' },
  { id: 'pms-7527', code: 'PMS 7527 C', hex: '#D6D2C4' },
  { id: 'pms-wg6', code: 'PMS Warm Gray 6', hex: '#A59C94' },
  { id: 'pms-cg4', code: 'PMS Cool Gray 4', hex: '#BBBCBC' },
  { id: 'pms-cg11', code: 'PMS Cool Gray 11', hex: '#53565A' },
  { id: 'pms-432', code: 'PMS 432 C', hex: '#333F48' },
  { id: 'pms-blk6', code: 'PMS Black 6 C', hex: '#101820' },
];
