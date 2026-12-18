export interface PowerLimiterEntry {
    groupLabel: string;
    dayaVA: number;
    dayaLabel: string;
    breakerLabel: string;
    kwhMeter: string;
    ctRatio?: string;
    ptRatio?: string;
    faktorKali: number;
}

export const TANGGA_DAYA_GROUPS: { label: string; items: PowerLimiterEntry[] }[] = [
    {
        label: '1 Phasa (TR)',
        items: [
            { groupLabel: '1 Phasa (TR)', dayaVA: 450, dayaLabel: '450 VA', breakerLabel: 'MCB 2 A', kwhMeter: 'kWh 1 Phasa 5(20)A', faktorKali: 1 },
            { groupLabel: '1 Phasa (TR)', dayaVA: 900, dayaLabel: '900 VA', breakerLabel: 'MCB 4 A', kwhMeter: 'kWh 1 Phasa 5(20)A', faktorKali: 1 },
            { groupLabel: '1 Phasa (TR)', dayaVA: 1300, dayaLabel: '1.300 VA', breakerLabel: 'MCB 6 A', kwhMeter: 'kWh 1 Phasa 5(20)A', faktorKali: 1 },
            { groupLabel: '1 Phasa (TR)', dayaVA: 2200, dayaLabel: '2.200 VA', breakerLabel: 'MCB 10 A', kwhMeter: 'kWh 1 Phasa 5(20)A', faktorKali: 1 },
            { groupLabel: '1 Phasa (TR)', dayaVA: 3500, dayaLabel: '3.500 VA', breakerLabel: 'MCB 16 A', kwhMeter: 'kWh 1 Phasa 5(20)A', faktorKali: 1 },
            { groupLabel: '1 Phasa (TR)', dayaVA: 4400, dayaLabel: '4.400 VA', breakerLabel: 'MCB 20 A', kwhMeter: 'kWh 1 Phasa 5(20)A', faktorKali: 1 },
            { groupLabel: '1 Phasa (TR)', dayaVA: 5500, dayaLabel: '5.500 VA', breakerLabel: 'MCB 25 A', kwhMeter: 'kWh 1 Phasa 20(60)A', faktorKali: 1 },
        ],
    },
    {
        label: '3 Phasa Langsung (TR)',
        items: [
            { groupLabel: '3 Phasa Langsung (TR)', dayaVA: 6600, dayaLabel: '6.600 VA', breakerLabel: 'MCB 3x10 A', kwhMeter: 'kWh 3 Phasa 5(20)A', faktorKali: 1 },
            { groupLabel: '3 Phasa Langsung (TR)', dayaVA: 10600, dayaLabel: '10.600 VA', breakerLabel: 'MCB 3x16 A', kwhMeter: 'kWh 3 Phasa 5(20)A', faktorKali: 1 },
            { groupLabel: '3 Phasa Langsung (TR)', dayaVA: 13200, dayaLabel: '13.200 VA', breakerLabel: 'MCB 3x20 A', kwhMeter: 'kWh 3 Phasa 5(20)A', faktorKali: 1 },
            { groupLabel: '3 Phasa Langsung (TR)', dayaVA: 16500, dayaLabel: '16.500 VA', breakerLabel: 'MCB 3x25 A', kwhMeter: 'kWh 3 Phasa 20(60)A', faktorKali: 1 },
            { groupLabel: '3 Phasa Langsung (TR)', dayaVA: 23000, dayaLabel: '23.000 VA', breakerLabel: 'MCB 3x35 A', kwhMeter: 'kWh 3 Phasa 20(60)A', faktorKali: 1 },
            { groupLabel: '3 Phasa Langsung (TR)', dayaVA: 33000, dayaLabel: '33.000 VA', breakerLabel: 'MCB 3x50 A', kwhMeter: 'kWh 3 Phasa 5(80)A', faktorKali: 1 },
            { groupLabel: '3 Phasa Langsung (TR)', dayaVA: 41500, dayaLabel: '41.500 VA', breakerLabel: 'MCB 3x63 A', kwhMeter: 'kWh 3 Phasa 5(80)A', faktorKali: 1 },
        ],
    },
    {
        label: '3 Phasa Tak Langsung (TR)',
        items: [
            { groupLabel: '3 Phasa Tak Langsung (TR)', dayaVA: 53000, dayaLabel: '53.000 VA', breakerLabel: 'MCCB 80 A', ctRatio: '100/5 A', faktorKali: 20, kwhMeter: 'kWh Meter Cls 0.5s' },
            { groupLabel: '3 Phasa Tak Langsung (TR)', dayaVA: 66000, dayaLabel: '66.000 VA', breakerLabel: 'MCCB 100 A', ctRatio: '100/5 A', faktorKali: 20, kwhMeter: 'kWh Meter Cls 0.5s' },
            { groupLabel: '3 Phasa Tak Langsung (TR)', dayaVA: 82500, dayaLabel: '82.500 VA', breakerLabel: 'MCCB 125 A', ctRatio: '150/5 A', faktorKali: 30, kwhMeter: 'kWh Meter Cls 0.5s' },
            { groupLabel: '3 Phasa Tak Langsung (TR)', dayaVA: 105000, dayaLabel: '105.000 VA', breakerLabel: 'MCCB 160 A', ctRatio: '150/5 A', faktorKali: 40, kwhMeter: 'kWh Meter Cls 0.5s' },
            { groupLabel: '3 Phasa Tak Langsung (TR)', dayaVA: 131000, dayaLabel: '131.000 VA', breakerLabel: 'MCCB 200 A', ctRatio: '200/5 A', faktorKali: 40, kwhMeter: 'kWh Meter Cls 0.5s' },
            { groupLabel: '3 Phasa Tak Langsung (TR)', dayaVA: 147000, dayaLabel: '147.000 VA', breakerLabel: 'MCCB 225 A', ctRatio: '250/5 A', faktorKali: 50, kwhMeter: 'kWh Meter Cls 0.5s' },
            { groupLabel: '3 Phasa Tak Langsung (TR)', dayaVA: 164000, dayaLabel: '164.000 VA', breakerLabel: 'MCCB 250 A', ctRatio: '250/5 A', faktorKali: 50, kwhMeter: 'kWh Meter Cls 0.5s' },
            { groupLabel: '3 Phasa Tak Langsung (TR)', dayaVA: 197000, dayaLabel: '197.000 VA', breakerLabel: 'MCCB 300 A', ctRatio: '300/5 A', faktorKali: 60, kwhMeter: 'kWh Meter Cls 0.5s' },
        ],
    },
    {
        label: '3 Phasa Tak Langsung (TM)',
        items: [
            { groupLabel: '3 Phasa Tak Langsung (TM)', dayaVA: 240000, dayaLabel: '240 kVA', breakerLabel: 'Setting Relay 6,9 A', ctRatio: '10/5 A', ptRatio: '20kV/100V', faktorKali: 400, kwhMeter: 'kWh Meter Cls 0.2s' },
            { groupLabel: '3 Phasa Tak Langsung (TM)', dayaVA: 345000, dayaLabel: '345 kVA', breakerLabel: 'Setting Relay 10 A', ctRatio: '10/5 A', ptRatio: '20kV/100V', faktorKali: 400, kwhMeter: 'kWh Meter Cls 0.2s' },
            { groupLabel: '3 Phasa Tak Langsung (TM)', dayaVA: 555000, dayaLabel: '555 kVA', breakerLabel: 'Setting Relay 16 A', ctRatio: '20/5 A', ptRatio: '20kV/100V', faktorKali: 800, kwhMeter: 'kWh Meter Cls 0.2s' },
            { groupLabel: '3 Phasa Tak Langsung (TM)', dayaVA: 690000, dayaLabel: '690 kVA', breakerLabel: 'Setting Relay 20 A', ctRatio: '20/5 A', ptRatio: '20kV/100V', faktorKali: 800, kwhMeter: 'kWh Meter Cls 0.2s' },
            { groupLabel: '3 Phasa Tak Langsung (TM)', dayaVA: 1110000, dayaLabel: '1.110 kVA', breakerLabel: 'Setting Relay 32 A', ctRatio: '40/5 A', ptRatio: '20kV/100V', faktorKali: 1600, kwhMeter: 'kWh Meter Cls 0.2s' },
            { groupLabel: '3 Phasa Tak Langsung (TM)', dayaVA: 2180000, dayaLabel: '2.180 kVA', breakerLabel: 'Setting Relay 63 A', ctRatio: '75/5 A', ptRatio: '20kV/100V', faktorKali: 3000, kwhMeter: 'kWh Meter Cls 0.2s' },
        ],
    },
];

export const NON_LINE_TM_CONSTRUCTIONS = new Set([
    'GARDUCANTOLDISTRIBUSI',
    'GARDUCANTOLKHUSUS',
    'GARDUPORTALDISTRIBUSI',
    'GARDUPORTALKHUSUS',
    'GARDUPORTALRMU',
    'GARDUBETON',
    'STAYSET',
    'KONTRAMASK',
    'COAFTAK',
]);

export const NON_LINE_TR_CONSTRUCTIONS = new Set(['PEMBUMIANTR', 'STAYSETTR']);

export function isNonLineConstruction(network: 'JTM' | 'JTR', std: string): boolean {
    const key = std.trim().toUpperCase().replace(/\s+/g, '');
    return network === 'JTR' ? NON_LINE_TR_CONSTRUCTIONS.has(key) : NON_LINE_TM_CONSTRUCTIONS.has(key);
}

export function lookupPowerSpec(value?: string | null): PowerLimiterEntry | null {
    if (!value) return null;
    const digits = Number(value.replace(/[^0-9]/g, ''));
    if (!digits) return null;

    for (const grp of TANGGA_DAYA_GROUPS) {
        const exact = grp.items.find((i) => i.dayaVA === digits || i.dayaLabel.toLowerCase() === value.toLowerCase());
        if (exact) return exact;
    }
    return null;
}
