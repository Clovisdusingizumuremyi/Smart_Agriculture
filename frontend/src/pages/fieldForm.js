export const fieldFormFields = (farms) => [
  { name: 'farmId', label: 'Farm', type: 'select', required: true, options: farms.map((f) => ({ value: f.id, label: f.name })) },
  { name: 'name', label: 'Field name', required: true },
  { name: 'areaHectares', label: 'Area (hectares)', type: 'number', required: true, min: 0.01 },
  { name: 'soilType', label: 'Soil type', placeholder: 'e.g. Volcanic loam' },
  { name: 'irrigationMethod', label: 'Irrigation method', type: 'select', options: ['Drip', 'Sprinkler', 'Furrow', 'Manual', 'Rain-fed'].map((v) => ({ value: v, label: v })) },
  { name: 'moistureThreshold', label: 'Moisture alert threshold (%)', type: 'number', min: 0, max: 100, help: 'An irrigation alert is sent when soil moisture falls below this value.' },
  { name: 'notes', label: 'Notes / characteristics', type: 'textarea' },
];

export const fieldInitial = (row, farmId) => row ? { ...row, farmId: row.farm.id } : { farmId: farmId ?? '', moistureThreshold: 30 };
